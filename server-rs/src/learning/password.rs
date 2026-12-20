use super::*;
use axum::extract::ConnectInfo;
use bcrypt::{hash as bcrypt_hash, verify as bcrypt_verify, DEFAULT_COST};
use std::net::SocketAddr;

#[derive(Deserialize)]
pub(crate) struct PasswordInput {
    #[serde(rename = "currentPassword")]
    current_password: String,
    #[serde(rename = "newPassword")]
    new_password: String,
}
pub(crate) async fn change_password(
    State(state): State<SharedState>,
    ConnectInfo(peer): ConnectInfo<SocketAddr>,
    headers: HeaderMap,
    Json(input): Json<PasswordInput>,
) -> Result<Json<Value>, ApiError> {
    enforce_auth_rate(&state, &headers, peer, "change_password", 10)?;
    let u = auth_user(&state, &headers).await?;
    if input.new_password.chars().count() < 10 || input.new_password.len() > 72 {
        return Err(ApiError::bad_request());
    }
    let hash: String = sqlx::query_scalar("SELECT password_hash FROM users WHERE id=$1")
        .bind(u.id)
        .fetch_one(&state.db)
        .await?;
    if hash == auth::oauth::NO_PASSWORD {
        return Err(ApiError::new(
            StatusCode::BAD_REQUEST,
            "oauth_password_unavailable",
        ));
    }
    if !bcrypt_verify(input.current_password, &hash).unwrap_or(false) {
        return Err(ApiError::new(
            StatusCode::UNAUTHORIZED,
            "invalid_credentials",
        ));
    }
    let next = bcrypt_hash(input.new_password, DEFAULT_COST).map_err(|_| ApiError::server())?;
    let mut transaction = state.db.begin().await?;
    let updated = sqlx::query(
        "UPDATE users SET password_hash=$1,must_change_password=false WHERE id=$2 AND password_hash=$3",
    )
        .bind(next)
        .bind(u.id)
        .bind(hash)
        .execute(&mut *transaction)
        .await?;
    if updated.rows_affected() == 0 {
        return Err(ApiError::new(StatusCode::CONFLICT, "password_changed"));
    }
    if let Some(token) = parse_cookie(&headers, SESSION_COOKIE) {
        sqlx::query("DELETE FROM sessions WHERE user_id=$1 AND token_hash<>$2")
            .bind(u.id)
            .bind(hash_token(&token))
            .execute(&mut *transaction)
            .await?;
    }
    transaction.commit().await?;
    Ok(Json(json!({"ok":true})))
}
