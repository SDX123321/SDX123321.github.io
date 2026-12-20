use super::*;
use axum::extract::{ConnectInfo, Path};
use serde::Deserialize;

const PAGE_SIZE: usize = 20;
const ENTRY_SELECT: &str = r#"
    SELECT entry.id, entry.resource, entry.parent_id, entry.anchor, entry.body, entry.is_public,
           entry.created_at, entry.updated_at, COALESCE(author.display_name, author.username) AS author,
           COALESCE(entry.user_id = $1, false) AS owned
    FROM community_entries entry
    JOIN users author ON author.id = entry.user_id
    LEFT JOIN community_entries parent ON parent.id = entry.parent_id
"#;
const VISIBLE: &str = r#"(entry.user_id = $1 OR
    (entry.is_public AND (entry.parent_id IS NULL OR parent.is_public)))"#;

#[derive(Serialize, sqlx::FromRow)]
#[serde(rename_all = "camelCase")]
struct Entry {
    id: Uuid,
    resource: String,
    parent_id: Option<Uuid>,
    anchor: Option<Value>,
    body: String,
    is_public: bool,
    created_at: DateTime<Utc>,
    updated_at: DateTime<Utc>,
    author: String,
    owned: bool,
}

#[derive(Deserialize)]
pub(crate) struct ListInput {
    resource: Option<String>,
    parent: Option<Uuid>,
    mine: Option<bool>,
    before: Option<String>,
}

#[derive(Deserialize, Serialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct Anchor {
    quote: String,
    section: Option<String>,
    prefix: Option<String>,
    suffix: Option<String>,
    offset: Option<u32>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct CreateInput {
    resource: String,
    parent_id: Option<Uuid>,
    anchor: Option<Anchor>,
    legacy_id: Option<String>,
    #[serde(flatten)]
    content: EntryContent,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct EntryContent {
    body: String,
    is_public: bool,
}

fn valid_resource(resource: &str) -> bool {
    resource.split_once('/').is_some_and(|(kind, id)| {
        matches!(kind, "course" | "replay")
            && (1..=80).contains(&id.len())
            && id
                .bytes()
                .all(|ch| ch.is_ascii_lowercase() || ch.is_ascii_digit() || ch == b'-')
    })
}

fn valid_anchor(anchor: &Anchor) -> bool {
    let length = anchor.quote.chars().count();
    !anchor.quote.trim().is_empty()
        && length <= 1000
        && !anchor.quote.contains('\0')
        && anchor.offset.is_none_or(|offset| offset <= 10_000_000)
        && anchor
            .section
            .as_ref()
            .is_none_or(|section| section.chars().count() <= 150 && !section.contains('\0'))
        && anchor
            .prefix
            .as_ref()
            .is_none_or(|prefix| prefix.chars().count() <= 64 && !prefix.contains('\0'))
        && anchor
            .suffix
            .as_ref()
            .is_none_or(|suffix| suffix.chars().count() <= 64 && !suffix.contains('\0'))
}

fn not_found() -> ApiError {
    ApiError::new(StatusCode::NOT_FOUND, "entry_not_found")
}

async fn viewer(state: &SharedState, headers: &HeaderMap) -> Result<Option<Uuid>, ApiError> {
    match auth_user(state, headers).await {
        Ok(user) => Ok(Some(user.id)),
        Err(error) if error.status == StatusCode::UNAUTHORIZED => Ok(None),
        Err(error) => Err(error),
    }
}

async fn writer(state: &SharedState, headers: &HeaderMap) -> Result<Uuid, ApiError> {
    let user = auth_user(state, headers).await?;
    if user.must_change_password {
        return Err(ApiError::new(
            StatusCode::FORBIDDEN,
            "password_change_required",
        ));
    }
    Ok(user.id)
}

pub(crate) async fn list(
    State(state): State<SharedState>,
    headers: HeaderMap,
    Query(input): Query<ListInput>,
) -> Result<Json<Value>, ApiError> {
    let mine = input.mine.unwrap_or(false);
    if input
        .resource
        .as_deref()
        .is_some_and(|resource| !valid_resource(resource))
        || (mine && input.parent.is_some())
        || (!mine && input.resource.is_none())
    {
        return Err(ApiError::bad_request());
    }
    let user_id = viewer(&state, &headers).await?;
    if mine && user_id.is_none() {
        return Err(ApiError::unauthorized());
    }
    let (before_time, before_id) = if let Some(cursor) = input.before {
        let (time, id) = cursor.split_once('|').ok_or_else(ApiError::bad_request)?;
        (
            Some(
                time.parse::<DateTime<Utc>>()
                    .map_err(|_| ApiError::bad_request())?,
            ),
            Some(Uuid::parse_str(id).map_err(|_| ApiError::bad_request())?),
        )
    } else {
        (None, None)
    };
    let sql = format!(
        r#"{ENTRY_SELECT}
        WHERE ($2::text IS NULL OR entry.resource = $2)
          AND CASE WHEN $3 THEN entry.user_id = $1
              ELSE entry.parent_id IS NOT DISTINCT FROM $4 AND {VISIBLE} END
          AND ($5::timestamptz IS NULL OR (entry.created_at, entry.id) < ($5, $6))
        ORDER BY entry.created_at DESC, entry.id DESC LIMIT $7"#
    );
    let mut entries = sqlx::query_as::<_, Entry>(&sql)
        .bind(user_id)
        .bind(input.resource)
        .bind(mine)
        .bind(input.parent)
        .bind(before_time)
        .bind(before_id)
        .bind((PAGE_SIZE + 1) as i64)
        .fetch_all(&state.db)
        .await?;
    let next = if entries.len() > PAGE_SIZE {
        entries.pop();
        entries
            .last()
            .map(|entry| format!("{}|{}", entry.created_at.to_rfc3339(), entry.id))
    } else {
        None
    };
    Ok(Json(json!({ "entries": entries, "next": next })))
}

async fn get_entry(db: &PgPool, user_id: Option<Uuid>, id: Uuid) -> Result<Entry, ApiError> {
    let sql = format!("{ENTRY_SELECT} WHERE entry.id = $2 AND {VISIBLE}");
    sqlx::query_as(&sql)
        .bind(user_id)
        .bind(id)
        .fetch_optional(db)
        .await?
        .ok_or_else(not_found)
}

pub(crate) async fn detail(
    State(state): State<SharedState>,
    headers: HeaderMap,
    Path(id): Path<Uuid>,
) -> Result<Json<Value>, ApiError> {
    let user_id = viewer(&state, &headers).await?;
    Ok(Json(
        json!({ "entry": get_entry(&state.db, user_id, id).await? }),
    ))
}

pub(crate) async fn create(
    State(state): State<SharedState>,
    ConnectInfo(peer): ConnectInfo<SocketAddr>,
    headers: HeaderMap,
    Json(input): Json<CreateInput>,
) -> Result<(StatusCode, Json<Value>), ApiError> {
    enforce_auth_rate(&state, &headers, peer, "community_write", 30)?;
    let user_id = writer(&state, &headers).await?;
    let body = input.content.body.trim();
    if !valid_resource(&input.resource)
        || body.chars().count() > 2000
        || body.contains('\0')
        || (input.anchor.is_none() && (body.is_empty() || !input.content.is_public))
        || (input.anchor.is_some() && input.parent_id.is_some())
        || input
            .anchor
            .as_ref()
            .is_some_and(|anchor| !valid_anchor(anchor))
        || input.legacy_id.as_ref().is_some_and(|id| {
            input.anchor.is_none()
                || input.content.is_public
                || id.len() > 64
                || !id.strip_prefix("ann_").is_some_and(|suffix| {
                    !suffix.is_empty() && suffix.bytes().all(|ch| ch.is_ascii_digit())
                })
        })
    {
        return Err(ApiError::bad_request());
    }
    let mut transaction = state.db.begin().await?;
    if let Some(parent) = input.parent_id {
        let visible: Option<Uuid> = sqlx::query_scalar(
            "SELECT id FROM community_entries WHERE id=$1 AND resource=$2 AND is_public AND parent_id IS NULL FOR SHARE",
        )
        .bind(parent)
        .bind(&input.resource)
        .fetch_optional(&mut *transaction)
        .await?;
        visible.ok_or_else(not_found)?;
    }
    let id: Option<Uuid> = sqlx::query_scalar(
        r#"INSERT INTO community_entries (resource, user_id, parent_id, anchor, body, is_public, legacy_id)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           ON CONFLICT (user_id, resource, legacy_id) DO NOTHING RETURNING id"#,
    )
    .bind(&input.resource)
    .bind(user_id)
    .bind(input.parent_id)
    .bind(input.anchor.map(|anchor| json!(anchor)))
    .bind(body)
    .bind(input.content.is_public)
    .bind(&input.legacy_id)
    .fetch_optional(&mut *transaction)
    .await?;
    let (status, id) = match id {
        Some(id) => (StatusCode::CREATED, id),
        None => (
            StatusCode::OK,
            sqlx::query_scalar(
                "SELECT id FROM community_entries WHERE user_id=$1 AND resource=$2 AND legacy_id=$3",
            )
            .bind(user_id)
            .bind(&input.resource)
            .bind(input.legacy_id)
            .fetch_one(&mut *transaction)
            .await?,
        ),
    };
    transaction.commit().await?;
    Ok((
        status,
        Json(json!({ "entry": get_entry(&state.db, Some(user_id), id).await? })),
    ))
}

pub(crate) async fn update(
    State(state): State<SharedState>,
    ConnectInfo(peer): ConnectInfo<SocketAddr>,
    headers: HeaderMap,
    Path(id): Path<Uuid>,
    Json(input): Json<EntryContent>,
) -> Result<Json<Value>, ApiError> {
    enforce_auth_rate(&state, &headers, peer, "community_write", 30)?;
    let user_id = writer(&state, &headers).await?;
    let body = input.body.trim();
    if body.chars().count() > 2000 || body.contains('\0') {
        return Err(ApiError::bad_request());
    }
    let updated = sqlx::query(
        r#"UPDATE community_entries SET body=$3, is_public=$4, updated_at=now()
           WHERE id=$1 AND user_id=$2 AND (anchor IS NOT NULL OR ($3 <> '' AND $4))"#,
    )
    .bind(id)
    .bind(user_id)
    .bind(body)
    .bind(input.is_public)
    .execute(&state.db)
    .await?;
    if updated.rows_affected() == 0 {
        let entry = get_entry(&state.db, Some(user_id), id).await?;
        return Err(if entry.owned {
            ApiError::bad_request()
        } else {
            not_found()
        });
    }
    Ok(Json(
        json!({ "entry": get_entry(&state.db, Some(user_id), id).await? }),
    ))
}

pub(crate) async fn remove(
    State(state): State<SharedState>,
    headers: HeaderMap,
    Path(id): Path<Uuid>,
) -> Result<StatusCode, ApiError> {
    let user_id = auth_user(&state, &headers).await?.id;
    let deleted = sqlx::query("DELETE FROM community_entries WHERE id=$1 AND user_id=$2")
        .bind(id)
        .bind(user_id)
        .execute(&state.db)
        .await?;
    if deleted.rows_affected() == 0 {
        return Err(not_found());
    }
    Ok(StatusCode::NO_CONTENT)
}
