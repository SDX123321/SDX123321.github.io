use super::*;
use axum::extract::{ConnectInfo, Path, Query};
use crate::types::UserSession;
use base64::Engine as _;
use serde::Deserialize;

const PAGE_LIMIT: i64 = 20;
const MAX_CONTENT_LENGTH: usize = 2000;

const COMMENT_SELECT: &str = r#"
    SELECT c.id, c.parent_id, c.content, c.status, c.edited, c.created_at, c.updated_at,
           u.username AS author_name, u.role AS author_role,
           (SELECT COUNT(*) FROM comment_reactions r WHERE r.comment_id = c.id AND r.reaction = 'like') AS likes,
           EXISTS(SELECT 1 FROM comment_reactions r WHERE r.comment_id = c.id AND r.user_id = $2 AND r.reaction = 'like') AS liked
    FROM comments c JOIN users u ON u.id = c.user_id
"#;

#[derive(Deserialize)]
pub(crate) struct ListParams {
    path: String,
    limit: Option<i64>,
    cursor: Option<String>,
}

#[derive(Deserialize)]
pub(crate) struct CreateBody {
    path: String,
    content: String,
    #[serde(rename = "parentId", alias = "parent_id")]
    parent_id: Option<Uuid>,
}

#[derive(Deserialize)]
pub(crate) struct UpdateBody {
    content: String,
}

#[derive(Deserialize)]
pub(crate) struct ReportBody {
    reason: String,
    detail: Option<String>,
}

struct CommentRow {
    id: Uuid,
    parent_id: Option<Uuid>,
    content: String,
    status: String,
    edited: bool,
    created_at: DateTime<Utc>,
    #[allow(dead_code)]
    updated_at: DateTime<Utc>,
    author_name: String,
    author_role: String,
    likes: i64,
    liked: bool,
}

impl<'r> sqlx::FromRow<'r, sqlx::postgres::PgRow> for CommentRow {
    fn from_row(row: &'r sqlx::postgres::PgRow) -> Result<Self, sqlx::Error> {
        use sqlx::Row;
        Ok(Self {
            id: row.try_get("id")?,
            parent_id: row.try_get("parent_id")?,
            content: row.try_get("content")?,
            status: row.try_get("status")?,
            edited: row.try_get("edited")?,
            created_at: row.try_get("created_at")?,
            updated_at: row.try_get("updated_at")?,
            author_name: row.try_get("author_name")?,
            author_role: row.try_get("author_role")?,
            likes: row.try_get::<i64, _>("likes")?,
            liked: row.try_get("liked")?,
        })
    }
}

fn serialize(row: &CommentRow) -> Value {
    let visible = row.status == "visible";
    json!({
        "id": row.id,
        "parentId": row.parent_id,
        "content": if visible { Some(row.content.as_str()) } else { None },
        "status": row.status,
        "edited": row.edited,
        "createdAt": row.created_at.to_rfc3339(),
        "author": { "username": row.author_name, "role": row.author_role },
        "likes": row.likes,
        "liked": row.liked,
    })
}

fn valid_path(path: &str) -> bool {
    !path.is_empty()
        && path.len() <= 300
        && path.starts_with('/')
        && !path.chars().any(char::is_whitespace)
}

fn valid_content(text: &str) -> bool {
    !text.is_empty()
        && text.chars().count() <= MAX_CONTENT_LENGTH
        && !text.contains('\0')
}

async fn optional_viewer(state: &SharedState, headers: &HeaderMap) -> Result<Option<Uuid>, ApiError> {
    match auth_user(state, headers).await {
        Ok(user) => Ok(Some(user.id)),
        Err(error) if error.status == StatusCode::UNAUTHORIZED => Ok(None),
        Err(error) => Err(error),
    }
}

async fn require_writer(state: &SharedState, headers: &HeaderMap) -> Result<UserSession, ApiError> {
    let user = auth_user(state, headers).await?;
    if user.must_change_password {
        return Err(ApiError::new(StatusCode::FORBIDDEN, "password_change_required"));
    }
    Ok(user)
}

pub(crate) async fn health() -> Json<Value> {
    Json(json!({ "ok": true, "service": "comments-rust" }))
}

pub(crate) async fn list(
    State(state): State<SharedState>,
    headers: HeaderMap,
    Query(params): Query<ListParams>,
) -> Result<Json<Value>, ApiError> {
    if !valid_path(&params.path) {
        return Err(ApiError::new(StatusCode::BAD_REQUEST, "invalid_input"));
    }
    let limit = params.limit.unwrap_or(PAGE_LIMIT).clamp(1, 50);
    let (cursor_time, cursor_id) = match params.cursor {
        Some(raw) => {
            let decoded = base64::engine::general_purpose::URL_SAFE_NO_PAD
                .decode(raw.as_bytes())
                .map_err(|_| ApiError::new(StatusCode::BAD_REQUEST, "invalid_cursor"))?;
            let text = String::from_utf8(decoded)
                .map_err(|_| ApiError::new(StatusCode::BAD_REQUEST, "invalid_cursor"))?;
            let (time_str, id_str) = text
                .split_once('|')
                .ok_or_else(|| ApiError::new(StatusCode::BAD_REQUEST, "invalid_cursor"))?;
            let time = DateTime::parse_from_rfc3339(time_str)
                .map_err(|_| ApiError::new(StatusCode::BAD_REQUEST, "invalid_cursor"))?
                .with_timezone(&Utc);
            let id = Uuid::parse_str(id_str)
                .map_err(|_| ApiError::new(StatusCode::BAD_REQUEST, "invalid_cursor"))?;
            (Some(time), Some(id))
        }
        None => (None, None),
    };
    let viewer_id = optional_viewer(&state, &headers).await?;
    let sql = format!(
        "{COMMENT_SELECT} WHERE c.page_path = $1 AND c.parent_id IS NULL AND c.status = 'visible'
         AND ($3::timestamptz IS NULL OR (c.created_at, c.id) < ($3, $4))
         ORDER BY c.created_at DESC, c.id DESC LIMIT $5"
    );
    let mut rows = sqlx::query_as::<_, CommentRow>(&sql)
        .bind(&params.path)
        .bind(viewer_id)
        .bind(cursor_time)
        .bind(cursor_id)
        .bind(limit + 1)
        .fetch_all(&state.db)
        .await?;
    let has_more = rows.len() > limit as usize;
    if has_more {
        rows.truncate(limit as usize);
    }
    let next_cursor = if has_more {
        rows.last().map(|last| {
            let raw = format!("{}|{}", last.created_at.to_rfc3339(), last.id);
            base64::engine::general_purpose::URL_SAFE_NO_PAD.encode(raw.as_bytes())
        })
    } else {
        None
    };
    let total: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM comments WHERE page_path = $1 AND parent_id IS NULL AND status = 'visible'",
    )
    .bind(&params.path)
    .fetch_one(&state.db)
    .await?;

    let parent_ids: Vec<Uuid> = rows.iter().map(|row| row.id).collect();
    let replies = if parent_ids.is_empty() {
        Vec::new()
    } else {
        let reply_sql = format!(
            "{COMMENT_SELECT} WHERE c.parent_id = ANY($1::uuid[]) AND c.status = 'visible'
             ORDER BY c.created_at ASC, c.id ASC"
        );
        sqlx::query_as::<_, CommentRow>(&reply_sql)
            .bind(&parent_ids)
            .bind(viewer_id)
            .fetch_all(&state.db)
            .await?
    };
    let mut grouped: std::collections::HashMap<Uuid, Vec<Value>> = std::collections::HashMap::new();
    for reply in &replies {
        if let Some(pid) = reply.parent_id {
            grouped.entry(pid).or_default().push(serialize(reply));
        }
    }
    let comments: Vec<Value> = rows
        .iter()
        .map(|row| {
            let mut value = serialize(row);
            value["replies"] = json!(grouped.get(&row.id).cloned().unwrap_or_default());
            value
        })
        .collect();
    Ok(Json(json!({ "comments": comments, "total": total, "nextCursor": next_cursor })))
}

pub(crate) async fn create(
    State(state): State<SharedState>,
    ConnectInfo(peer): ConnectInfo<SocketAddr>,
    headers: HeaderMap,
    Json(body): Json<CreateBody>,
) -> Result<(StatusCode, Json<Value>), ApiError> {
    enforce_auth_rate(&state, &headers, peer, "comment_create", 20)?;
    let user = require_writer(&state, &headers).await?;
    let content = body.content.trim();
    if !valid_path(&body.path) || !valid_content(content) {
        return Err(ApiError::new(StatusCode::BAD_REQUEST, "invalid_input"));
    }
    let mut parent_id = body.parent_id;
    if let Some(pid) = parent_id {
        let row: Option<(Option<Uuid>, String)> = sqlx::query_as(
            "SELECT parent_id, status FROM comments WHERE id = $1 AND page_path = $2",
        )
        .bind(pid)
        .bind(&body.path)
        .fetch_optional(&state.db)
        .await?;
        let Some((parent_parent, status)) = row else {
            return Err(ApiError::new(StatusCode::NOT_FOUND, "parent_not_found"));
        };
        if status != "visible" {
            return Err(ApiError::new(StatusCode::NOT_FOUND, "parent_not_found"));
        }
        parent_id = Some(parent_parent.unwrap_or(pid));
    }
    let id: Uuid = sqlx::query_scalar(
        "INSERT INTO comments (user_id, page_path, parent_id, content) VALUES ($1, $2, $3, $4) RETURNING id",
    )
    .bind(user.id)
    .bind(&body.path)
    .bind(parent_id)
    .bind(content)
    .fetch_one(&state.db)
    .await?;
    let sql = format!("{COMMENT_SELECT} WHERE c.id = $1");
    let row = sqlx::query_as::<_, CommentRow>(&sql)
        .bind(id)
        .bind(Some(user.id))
        .fetch_one(&state.db)
        .await?;
    let mut value = serialize(&row);
    value["replies"] = json!([]);
    Ok((StatusCode::CREATED, Json(json!({ "comment": value }))))
}

pub(crate) async fn update(
    State(state): State<SharedState>,
    headers: HeaderMap,
    Path(id): Path<Uuid>,
    Json(body): Json<UpdateBody>,
) -> Result<Json<Value>, ApiError> {
    let user = require_writer(&state, &headers).await?;
    let content = body.content.trim();
    if !valid_content(content) {
        return Err(ApiError::new(StatusCode::BAD_REQUEST, "invalid_input"));
    }
    let row: Option<(Uuid, String)> =
        sqlx::query_as("SELECT user_id, status FROM comments WHERE id = $1")
            .bind(id)
            .fetch_optional(&state.db)
            .await?;
    let Some((owner, status)) = row else {
        return Err(ApiError::new(StatusCode::NOT_FOUND, "comment_not_found"));
    };
    if status != "visible" {
        return Err(ApiError::new(StatusCode::NOT_FOUND, "comment_not_found"));
    }
    if owner != user.id && user.role != "admin" {
        return Err(ApiError::new(StatusCode::FORBIDDEN, "forbidden"));
    }
    sqlx::query("UPDATE comments SET content = $1, edited = true, updated_at = now() WHERE id = $2")
        .bind(content)
        .bind(id)
        .execute(&state.db)
        .await?;
    let sql = format!("{COMMENT_SELECT} WHERE c.id = $1");
    let updated = sqlx::query_as::<_, CommentRow>(&sql)
        .bind(id)
        .bind(Some(user.id))
        .fetch_one(&state.db)
        .await?;
    Ok(Json(json!({ "comment": serialize(&updated) })))
}

pub(crate) async fn remove(
    State(state): State<SharedState>,
    headers: HeaderMap,
    Path(id): Path<Uuid>,
) -> Result<Json<Value>, ApiError> {
    let user = require_writer(&state, &headers).await?;
    let row: Option<(Uuid,)> = sqlx::query_as("SELECT user_id FROM comments WHERE id = $1")
        .bind(id)
        .fetch_optional(&state.db)
        .await?;
    let Some((owner,)) = row else {
        return Err(ApiError::new(StatusCode::NOT_FOUND, "comment_not_found"));
    };
    let is_author = owner == user.id;
    if !is_author && user.role != "admin" {
        return Err(ApiError::new(StatusCode::FORBIDDEN, "forbidden"));
    }
    let status = if is_author { "deleted" } else { "hidden" };
    sqlx::query("UPDATE comments SET status = $1, updated_at = now() WHERE id = $2")
        .bind(status)
        .bind(id)
        .execute(&state.db)
        .await?;
    Ok(Json(json!({ "comment": { "id": id, "status": status } })))
}

pub(crate) async fn like(
    State(state): State<SharedState>,
    headers: HeaderMap,
    Path(id): Path<Uuid>,
) -> Result<Json<Value>, ApiError> {
    let user = require_writer(&state, &headers).await?;
    let exists: bool = sqlx::query_scalar(
        "SELECT EXISTS(SELECT 1 FROM comments WHERE id = $1 AND status = 'visible')",
    )
    .bind(id)
    .fetch_one(&state.db)
    .await?;
    if !exists {
        return Err(ApiError::new(StatusCode::NOT_FOUND, "comment_not_found"));
    }
    let deleted = sqlx::query(
        "DELETE FROM comment_reactions WHERE comment_id = $1 AND user_id = $2 AND reaction = 'like'",
    )
    .bind(id)
    .bind(user.id)
    .execute(&state.db)
    .await?
    .rows_affected();
    let liked = deleted == 0;
    if liked {
        sqlx::query(
            "INSERT INTO comment_reactions (comment_id, user_id, reaction) VALUES ($1, $2, 'like') ON CONFLICT DO NOTHING",
        )
        .bind(id)
        .bind(user.id)
        .execute(&state.db)
        .await?;
    }
    let likes: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM comment_reactions WHERE comment_id = $1 AND reaction = 'like'",
    )
    .bind(id)
    .fetch_one(&state.db)
    .await?;
    Ok(Json(json!({ "liked": liked, "likes": likes })))
}

pub(crate) async fn report(
    State(state): State<SharedState>,
    ConnectInfo(peer): ConnectInfo<SocketAddr>,
    headers: HeaderMap,
    Path(id): Path<Uuid>,
    Json(body): Json<ReportBody>,
) -> Result<(StatusCode, Json<Value>), ApiError> {
    enforce_auth_rate(&state, &headers, peer, "comment_report", 10)?;
    let user = require_writer(&state, &headers).await?;
    if !matches!(body.reason.as_str(), "spam" | "abuse" | "porn" | "politics" | "other")
        || body.detail.as_ref().is_some_and(|d| d.chars().count() > 500)
    {
        return Err(ApiError::new(StatusCode::BAD_REQUEST, "invalid_input"));
    }
    let exists: bool = sqlx::query_scalar("SELECT EXISTS(SELECT 1 FROM comments WHERE id = $1)")
        .bind(id)
        .fetch_one(&state.db)
        .await?;
    if !exists {
        return Err(ApiError::new(StatusCode::NOT_FOUND, "comment_not_found"));
    }
    sqlx::query(
        "INSERT INTO comment_reports (comment_id, reporter_id, reason, detail) VALUES ($1, $2, $3, $4)",
    )
    .bind(id)
    .bind(user.id)
    .bind(&body.reason)
    .bind(body.detail.as_deref().filter(|d| !d.trim().is_empty()))
    .execute(&state.db)
    .await?;
    Ok((StatusCode::CREATED, Json(json!({ "ok": true }))))
}
