use super::*;
use axum::{
    extract::{ConnectInfo, Path},
    http::header,
    response::{IntoResponse, Redirect, Response},
};
use base64::{engine::general_purpose::URL_SAFE_NO_PAD, Engine};
use jsonwebtoken::{decode, decode_header, jwk::Jwk, Algorithm, DecodingKey, Validation};
use reqwest::Url;
use serde::Deserialize;
use std::{env, net::SocketAddr, time::Duration};

pub(crate) const NO_PASSWORD: &str = "!oauth";
const BROWSER_COOKIE: &str = "exam_review_oauth";
const ROUTE: &str = "/api/auth/oauth";

#[derive(Clone, Copy)]
enum Provider {
    Google,
    X,
    Telegram,
}

impl Provider {
    fn slug(self) -> &'static str {
        match self {
            Self::Google => "google",
            Self::X => "x",
            Self::Telegram => "telegram",
        }
    }

    fn endpoints(self) -> (&'static str, &'static str, &'static str) {
        match self {
            Self::Google => (
                "https://accounts.google.com/o/oauth2/v2/auth",
                "https://oauth2.googleapis.com/token",
                "openid profile",
            ),
            Self::X => (
                "https://x.com/i/oauth2/authorize",
                "https://api.x.com/2/oauth2/token",
                "tweet.read users.read",
            ),
            Self::Telegram => (
                "https://oauth.telegram.org/auth",
                "https://oauth.telegram.org/token",
                "openid profile",
            ),
        }
    }

    fn oidc(self) -> Option<(&'static str, &'static str)> {
        match self {
            Self::Google => Some((
                "https://accounts.google.com",
                "https://www.googleapis.com/oauth2/v3/certs",
            )),
            Self::Telegram => Some((
                "https://oauth.telegram.org",
                "https://oauth.telegram.org/.well-known/jwks.json",
            )),
            Self::X => None,
        }
    }
}

struct Client {
    provider: Provider,
    id: String,
    secret: String,
}

pub(crate) struct Settings {
    origin: Url,
    clients: Vec<Client>,
    http: reqwest::Client,
}

fn public_origin(raw: &str) -> Option<Url> {
    let origin = Url::parse(raw).ok()?;
    let loopback = matches!(origin.host_str(), Some("localhost" | "127.0.0.1" | "[::1]"));
    let allowed_scheme = origin.scheme() == "https" || (origin.scheme() == "http" && loopback);
    (allowed_scheme
        && origin.path() == "/"
        && origin.host_str().is_some()
        && origin.username().is_empty()
        && origin.password().is_none()
        && origin.query().is_none()
        && origin.fragment().is_none())
    .then_some(origin)
}

fn return_url(origin: &Url, path: &str) -> Url {
    if !path.starts_with('/')
        || path.starts_with("//")
        || path.contains('\\')
        || path.chars().any(char::is_control)
        || path.len() > 2048
    {
        return origin.clone();
    }
    origin
        .join(path)
        .ok()
        .filter(|url| url.origin() == origin.origin())
        .unwrap_or_else(|| origin.clone())
}

impl Settings {
    pub(crate) fn from_env() -> anyhow::Result<Option<Self>> {
        let mut clients = Vec::new();
        for provider in [Provider::Google, Provider::X, Provider::Telegram] {
            let prefix = provider.slug().to_ascii_uppercase();
            let id = env::var(format!("OAUTH_{prefix}_CLIENT_ID")).unwrap_or_default();
            let secret = env::var(format!("OAUTH_{prefix}_CLIENT_SECRET")).unwrap_or_default();
            if !id.trim().is_empty() && !secret.trim().is_empty() {
                clients.push(Client {
                    provider,
                    id: id.trim().to_owned(),
                    secret: secret.trim().to_owned(),
                });
            }
        }
        if clients.is_empty() {
            return Ok(None);
        }
        let base = env::var("OAUTH_PUBLIC_ORIGIN").or_else(|_| env::var("CLIENT_ORIGIN"))?;
        let origin =
            public_origin(&base).ok_or_else(|| anyhow::anyhow!("Invalid OAuth public origin"))?;
        let http = reqwest::Client::builder()
            .redirect(reqwest::redirect::Policy::none())
            .timeout(Duration::from_secs(15))
            .build()?;
        Ok(Some(Self {
            origin,
            clients,
            http,
        }))
    }

    fn client(&self, slug: &str) -> Result<&Client, ApiError> {
        self.clients
            .iter()
            .find(|client| client.provider.slug() == slug)
            .ok_or_else(unavailable)
    }

    fn callback_url(&self, provider: Provider) -> String {
        format!(
            "{}{ROUTE}/{}/callback",
            self.origin.origin().ascii_serialization(),
            provider.slug()
        )
    }

    fn cookie(&self, value: &str, max_age: u16) -> Result<HeaderValue, ApiError> {
        let secure = if self.origin.scheme() == "https" {
            "; Secure"
        } else {
            ""
        };
        HeaderValue::from_str(&format!(
            "{BROWSER_COOKIE}={value}; Path={ROUTE}/; HttpOnly; SameSite=Lax; Max-Age={max_age}{secure}"
        ))
        .map_err(|_| ApiError::server())
    }
}

fn unavailable() -> ApiError {
    ApiError::new(StatusCode::NOT_FOUND, "oauth_unavailable")
}

fn provider_error() -> ApiError {
    ApiError::new(StatusCode::BAD_GATEWAY, "oauth_provider_error")
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct Start {
    return_to: Option<String>,
}

#[derive(Deserialize)]
pub(crate) struct Callback {
    code: Option<String>,
    state: Option<String>,
    error: Option<String>,
}

#[derive(sqlx::FromRow)]
struct Attempt {
    verifier: String,
    nonce: String,
    return_to: String,
}

#[derive(Deserialize)]
struct TokenResponse {
    access_token: Option<String>,
    id_token: Option<String>,
}

#[derive(Deserialize)]
struct OidcClaims {
    sub: String,
    nonce: Option<String>,
    iat: i64,
    aud: Value,
    azp: Option<String>,
    name: Option<String>,
}

#[derive(Deserialize)]
struct Jwks {
    keys: Vec<Value>,
}

#[derive(Deserialize)]
struct XProfile {
    data: XUser,
}

#[derive(Deserialize)]
struct XUser {
    id: String,
    name: String,
}

struct Identity {
    subject: String,
    name: Option<String>,
}

pub(crate) async fn providers(State(state): State<SharedState>) -> Json<Value> {
    let providers: Vec<_> = state
        .oauth
        .iter()
        .flat_map(|settings| settings.clients.iter().map(|client| client.provider.slug()))
        .collect();
    Json(json!({ "providers": providers }))
}

pub(crate) async fn start(
    State(state): State<SharedState>,
    ConnectInfo(peer): ConnectInfo<SocketAddr>,
    Path(slug): Path<String>,
    Query(input): Query<Start>,
    headers: HeaderMap,
) -> Result<Response, ApiError> {
    let settings = state.oauth.as_ref().ok_or_else(unavailable)?;
    let client = settings.client(&slug)?;
    enforce_auth_rate(&state, &headers, peer, "oauth_start", 15)?;
    let destination = return_url(&settings.origin, input.return_to.as_deref().unwrap_or("/"));
    if auth_user(&state, &headers).await.is_ok() {
        return Ok(redirect(destination.as_str()));
    }

    let browser = new_token();
    let state_token = new_token();
    let verifier = new_token();
    let nonce = new_token();
    sqlx::query(
        r#"INSERT INTO oauth_attempts (state_hash, provider, browser_hash, verifier, nonce, return_to, expires_at)
           VALUES ($1, $2, $3, $4, $5, $6, now() + interval '10 minutes')"#,
    )
    .bind(hash_token(&state_token))
    .bind(client.provider.slug())
    .bind(hash_token(&browser))
    .bind(&verifier)
    .bind(&nonce)
    .bind(destination.as_str())
    .execute(&state.db)
    .await?;

    let (authorization, _, scope) = client.provider.endpoints();
    let mut authorization = Url::parse(authorization).map_err(|_| ApiError::server())?;
    let mut params = authorization.query_pairs_mut();
    params
        .append_pair("response_type", "code")
        .append_pair("client_id", &client.id)
        .append_pair("redirect_uri", &settings.callback_url(client.provider))
        .append_pair("scope", scope)
        .append_pair("state", &state_token)
        .append_pair(
            "code_challenge",
            &URL_SAFE_NO_PAD.encode(Sha256::digest(verifier)),
        )
        .append_pair("code_challenge_method", "S256");
    if client.provider.oidc().is_some() {
        params.append_pair("nonce", &nonce);
    }
    drop(params);
    let mut response = redirect(authorization.as_str());
    response
        .headers_mut()
        .insert(header::SET_COOKIE, settings.cookie(&browser, 600)?);
    Ok(response)
}

fn redirect(destination: &str) -> Response {
    let mut response = Redirect::to(destination).into_response();
    response
        .headers_mut()
        .insert(header::CACHE_CONTROL, HeaderValue::from_static("no-store"));
    response.headers_mut().insert(
        header::REFERRER_POLICY,
        HeaderValue::from_static("no-referrer"),
    );
    response
}

async fn oidc_identity(
    settings: &Settings,
    client: &Client,
    nonce: &str,
    id_token: &str,
    issuer: &str,
    jwks_url: &str,
) -> Result<Identity, ApiError> {
    let header = decode_header(id_token).map_err(|_| provider_error())?;
    let allowed = match client.provider {
        Provider::Google => header.alg == Algorithm::RS256,
        Provider::Telegram => matches!(
            header.alg,
            Algorithm::RS256 | Algorithm::ES256 | Algorithm::EdDSA
        ),
        Provider::X => false,
    };
    let kid = header
        .kid
        .as_deref()
        .filter(|_| allowed)
        .ok_or_else(provider_error)?;
    let jwks: Jwks = settings
        .http
        .get(jwks_url)
        .send()
        .await
        .and_then(reqwest::Response::error_for_status)
        .map_err(|_| provider_error())?
        .json()
        .await
        .map_err(|_| provider_error())?;
    let jwk: Jwk = jwks
        .keys
        .into_iter()
        .find(|key| key.get("kid").and_then(Value::as_str) == Some(kid))
        .and_then(|key| serde_json::from_value(key).ok())
        .ok_or_else(provider_error)?;
    let key = DecodingKey::from_jwk(&jwk).map_err(|_| provider_error())?;
    let mut validation = Validation::new(header.alg);
    validation.leeway = 30;
    validation.validate_nbf = true;
    validation.set_required_spec_claims(&["exp", "iss", "aud", "sub"]);
    validation.set_audience(&[&client.id]);
    if matches!(client.provider, Provider::Google) {
        validation.set_issuer(&[issuer, "accounts.google.com"]);
    } else {
        validation.set_issuer(&[issuer]);
    }
    let claims = decode::<OidcClaims>(id_token, &key, &validation)
        .map_err(|_| provider_error())?
        .claims;
    let nonce_valid = match claims.nonce.as_deref() {
        Some(returned) => returned == nonce,
        None => matches!(client.provider, Provider::Telegram),
    };
    if !nonce_valid
        || claims.iat > Utc::now().timestamp() + 30
        || claims.azp.as_ref().is_some_and(|party| party != &client.id)
        || (claims
            .aud
            .as_array()
            .is_some_and(|audience| audience.len() > 1)
            && claims.azp.as_deref() != Some(client.id.as_str()))
    {
        return Err(provider_error());
    }
    Ok(Identity {
        subject: claims.sub,
        name: claims.name,
    })
}

async fn exchange(
    settings: &Settings,
    client: &Client,
    attempt: &Attempt,
    code: &str,
) -> Result<Identity, ApiError> {
    let (_, token_url, _) = client.provider.endpoints();
    let callback = settings.callback_url(client.provider);
    let mut form = vec![
        ("grant_type", "authorization_code"),
        ("code", code),
        ("redirect_uri", &callback),
        ("code_verifier", &attempt.verifier),
        ("client_id", &client.id),
    ];
    let request = settings.http.post(token_url);
    let request = if matches!(client.provider, Provider::Google) {
        form.push(("client_secret", &client.secret));
        request
    } else {
        request.basic_auth(&client.id, Some(&client.secret))
    };
    let token: TokenResponse = request
        .form(&form)
        .send()
        .await
        .and_then(reqwest::Response::error_for_status)
        .map_err(|_| provider_error())?
        .json()
        .await
        .map_err(|_| provider_error())?;

    if let Some((issuer, jwks_url)) = client.provider.oidc() {
        let id_token = token.id_token.as_deref().ok_or_else(provider_error)?;
        return oidc_identity(settings, client, &attempt.nonce, id_token, issuer, jwks_url).await;
    }
    let profile: XProfile = settings
        .http
        .get("https://api.x.com/2/users/me")
        .bearer_auth(token.access_token.ok_or_else(provider_error)?)
        .send()
        .await
        .and_then(reqwest::Response::error_for_status)
        .map_err(|_| provider_error())?
        .json()
        .await
        .map_err(|_| provider_error())?;
    Ok(Identity {
        subject: profile.data.id,
        name: Some(profile.data.name),
    })
}

async fn login_identity(
    state: &SharedState,
    provider: Provider,
    identity: Identity,
) -> Result<(Uuid, String), ApiError> {
    if !(1..=255).contains(&identity.subject.chars().count()) || identity.subject.contains('\0') {
        return Err(provider_error());
    }
    let mut transaction = state.db.begin().await?;
    sqlx::query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))")
        .bind(format!("{}:{}", provider.slug(), identity.subject))
        .execute(&mut *transaction)
        .await?;
    let existing = sqlx::query(
        r#"SELECT users.id, users.username, users.risk_status, users.locked_until
           FROM oauth_identities JOIN users ON users.id = oauth_identities.user_id
           WHERE provider=$1 AND subject=$2 FOR UPDATE OF users"#,
    )
    .bind(provider.slug())
    .bind(&identity.subject)
    .fetch_optional(&mut *transaction)
    .await?;

    let (id, username) = if let Some(user) = existing {
        let risk: String = user.try_get("risk_status")?;
        let locked_until: Option<DateTime<Utc>> = user.try_get("locked_until")?;
        if risk != "active" || locked_until.is_some_and(|until| until > Utc::now()) {
            return Err(ApiError::new(StatusCode::FORBIDDEN, "account_restricted"));
        }
        (user.try_get("id")?, user.try_get("username")?)
    } else {
        let name = identity.name.as_deref().map(str::trim).filter(|name| {
            (2..=32).contains(&name.chars().count()) && !name.chars().any(char::is_control)
        });
        let username = format!(
            "{}_{}",
            provider.slug(),
            &Uuid::new_v4().simple().to_string()[..20]
        );
        let id: Uuid = sqlx::query_scalar(
            "INSERT INTO users (username, display_name, password_hash) VALUES ($1,$2,$3) RETURNING id",
        ).bind(&username).bind(name).bind(NO_PASSWORD)
            .fetch_one(&mut *transaction).await?;
        sqlx::query("INSERT INTO oauth_identities (provider,subject,user_id) VALUES ($1,$2,$3)")
            .bind(provider.slug())
            .bind(&identity.subject)
            .bind(id)
            .execute(&mut *transaction)
            .await?;
        (id, username)
    };
    sqlx::query(
        "UPDATE users SET last_login_at=now(),failed_login_count=0,locked_until=NULL WHERE id=$1",
    )
    .bind(id)
    .execute(&mut *transaction)
    .await?;
    transaction.commit().await?;
    Ok((id, username))
}

pub(crate) async fn callback(
    State(state): State<SharedState>,
    ConnectInfo(peer): ConnectInfo<SocketAddr>,
    Path(slug): Path<String>,
    Query(input): Query<Callback>,
    headers: HeaderMap,
) -> Result<Response, ApiError> {
    let settings = state.oauth.as_ref().ok_or_else(unavailable)?;
    let client = settings.client(&slug)?;
    enforce_auth_rate(&state, &headers, peer, "oauth_callback", 20)?;
    let attempt = if let (Some(state_token), Some(browser)) = (
        input.state.as_deref(),
        parse_cookie(&headers, BROWSER_COOKIE),
    ) {
        sqlx::query_as::<_, Attempt>(
            r#"DELETE FROM oauth_attempts
               WHERE state_hash=$1 AND browser_hash=$2 AND provider=$3 AND expires_at>now()
               RETURNING verifier, nonce, return_to"#,
        )
        .bind(hash_token(state_token))
        .bind(hash_token(&browser))
        .bind(client.provider.slug())
        .fetch_optional(&state.db)
        .await?
    } else {
        None
    };
    let Some(attempt) = attempt else {
        let mut destination = settings.origin.clone();
        destination
            .query_pairs_mut()
            .append_pair("oauth", "expired");
        return Ok(redirect(destination.as_str()));
    };

    let mut destination = Url::parse(&attempt.return_to).map_err(|_| ApiError::server())?;
    let mut session = None;
    let result = match (input.error.as_deref(), input.code.as_deref()) {
        (Some("access_denied"), _) => "cancelled",
        (None, Some(code)) if (1..=2048).contains(&code.len()) => {
            match exchange(settings, client, &attempt, code).await {
                Ok(identity) => match login_identity(&state, client.provider, identity).await {
                    Ok((id, username)) => {
                        session = Some(create_session(&state, id).await?);
                        record_auth_event(
                            &state,
                            &headers,
                            Some(id),
                            &username,
                            "oauth_login_success",
                            "info",
                        )
                        .await;
                        "ok"
                    }
                    Err(error) if error.code == "account_restricted" => "restricted",
                    Err(_) => "failed",
                },
                Err(_) => "failed",
            }
        }
        _ => "failed",
    };
    destination.query_pairs_mut().append_pair("oauth", result);
    let mut response = redirect(destination.as_str());
    response
        .headers_mut()
        .append(header::SET_COOKIE, settings.cookie("", 0)?);
    if let Some(token) = session {
        let cookie = session_cookie(&token);
        let cookie = if settings.origin.scheme() == "https" && !cookie.ends_with("; Secure") {
            format!("{cookie}; Secure")
        } else {
            cookie
        };
        response.headers_mut().append(
            header::SET_COOKIE,
            HeaderValue::from_str(&cookie).map_err(|_| ApiError::server())?,
        );
    }
    Ok(response)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn oauth_return_keeps_course_and_annotation_but_rejects_external_hosts() {
        let origin = public_origin("https://study.example").unwrap();
        assert_eq!(
            return_url(&origin, "/courses/math?note=123#chapter").as_str(),
            "https://study.example/courses/math?note=123#chapter",
        );
        for path in [
            "https://other.example/",
            "//other.example/",
            "/\\other.example",
            "/\r\nother.example",
        ] {
            assert_eq!(return_url(&origin, path), origin, "{path:?}");
        }
    }

    #[test]
    fn oauth_public_origin_requires_https_outside_local_development() {
        assert!(public_origin("http://127.0.0.1:5173").is_some());
        for invalid in [
            "http://study.example",
            "https://user@study.example",
            "https://study.example/course",
            "https://study.example?return=other",
        ] {
            assert!(public_origin(invalid).is_none(), "{invalid}");
        }
    }
}
