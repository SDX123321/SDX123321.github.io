use super::*;

pub(crate) async fn me(
    State(state): State<SharedState>,
    headers: HeaderMap,
) -> Result<Json<Value>, ApiError> {
    let user = auth_user(&state, &headers).await?;
    let must_change = user.must_change_password;
    Ok(Json(
        json!({ "user": UserOut::from(user), "mustChangePassword": must_change }),
    ))
}

#[derive(serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct ProfileInput {
    display_name: String,
}

pub(crate) async fn update_profile(
    State(state): State<SharedState>,
    headers: HeaderMap,
    Json(input): Json<ProfileInput>,
) -> Result<Json<Value>, ApiError> {
    let mut user = auth_user(&state, &headers).await?;
    if user.must_change_password {
        return Err(ApiError::new(
            StatusCode::FORBIDDEN,
            "password_change_required",
        ));
    }
    let name = input.display_name.trim();
    if !name.is_empty()
        && (!(2..=32).contains(&name.chars().count()) || name.chars().any(char::is_control))
    {
        return Err(ApiError::bad_request());
    }
    user.display_name = (!name.is_empty()).then(|| name.to_owned());
    sqlx::query("UPDATE users SET display_name=$2 WHERE id=$1")
        .bind(user.id)
        .bind(&user.display_name)
        .execute(&state.db)
        .await?;
    Ok(Json(json!({ "user": UserOut::from(user) })))
}

pub(crate) async fn import_local(
    State(state): State<SharedState>,
    headers: HeaderMap,
    Json(input): Json<ImportInput>,
) -> Result<Json<Value>, ApiError> {
    let user = auth_user(&state, &headers).await?;
    if input.import_id.len() < 8 || input.import_id.len() > 128 {
        return Err(ApiError::bad_request());
    }
    let mut transaction = state.db.begin().await?;
    let inserted = sqlx::query("INSERT INTO local_imports (user_id, import_hash, summary) VALUES ($1, $2, $3) ON CONFLICT (user_id, import_hash) DO NOTHING")
        .bind(user.id).bind(input.import_id).bind(json!(&input.snapshot)).execute(&mut *transaction).await?.rows_affected() > 0;
    if inserted {
        sqlx::query("INSERT INTO study_events (user_id, event_type, payload) VALUES ($1, $2, $3)")
            .bind(user.id)
            .bind("local_import")
            .bind(json!(&input.snapshot))
            .execute(&mut *transaction)
            .await?;
        upsert_snapshot(&mut *transaction, user.id, &input.snapshot, "max").await?;
    }
    transaction.commit().await?;
    Ok(Json(
        json!({ "imported": inserted, "stats": get_stats(&state.db, user.id).await? }),
    ))
}
