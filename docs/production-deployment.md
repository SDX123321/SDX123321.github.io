# Production deployment

## Release inputs

- Build the immutable API and web images from `Dockerfile.api` and `Dockerfile.web`.
- Pushing a semantic version tag such as `v2.1.0` publishes both images to GHCR through `.github/workflows/release.yml`.
- Copy `.env.production.example` to a secret store and replace every placeholder. Never commit the resulting file.
- Provision PostgreSQL 16 with pgvector, Redis 7, persistent material storage, and a reachable Ollama service.
- Back up PostgreSQL before applying a release. The API and `npm run db:migrate` both apply tracked SQLx migrations idempotently.

## Docker Compose

```bash
cp .env.production.example .env
docker compose build
docker compose up -d
curl --fail http://127.0.0.1:8787/health/ready
```

The compose stack exposes the application on port 38080, Prometheus on 9090, and Grafana on 33000. Restrict the latter two at the firewall or reverse proxy. The database, Redis, and direct API ports bind to localhost. With `TRUST_PROXY_CLIENT_IP=true`, the API uses the last address in `X-Forwarded-For` for authentication rate limits. Enable this setting only when the API is reachable through a trusted proxy that appends the actual peer address.

## Kubernetes

1. Publish both images and replace the image names in `deploy/k8s/api.yaml` and `deploy/k8s/web.yaml`.
2. Update host names in `configmap.yaml` and `ingress.yaml`.
3. Create `exam-review-secrets` from the organization secret manager using `secret.example.yaml` as the key list.
4. Ensure the cluster provides the `ReadOnlyMany` materials PVC, ingress controller, TLS secret, database, Redis, and Ollama.
5. Apply the manifests, excluding the example secret.

```bash
kubectl apply -f deploy/k8s/namespace.yaml
kubectl apply -f deploy/k8s/configmap.yaml
kubectl apply -f deploy/k8s/api.yaml -f deploy/k8s/web.yaml -f deploy/k8s/ingress.yaml
kubectl -n exam-review rollout status deployment/exam-review-api
```

`/health/live` is process liveness. `/health/ready` verifies PostgreSQL before accepting traffic. `/metrics` is scraped by Prometheus directly or through the optional ServiceMonitor.

## Migration and rollback

Migrations live in `server-rs/migrations` and are recorded by SQLx in `_sqlx_migrations`. The legacy startup schema bootstrap remains temporarily for compatibility; every new schema change must be a numbered migration.

For rollback, restore the database backup if a migration is not backward compatible, deploy the prior image pair, and activate the previous embedding generation from the administrator interface. Do not delete the previous vector generation until the release observation window has ended.

## Operations

- Alerts: readiness unavailable for 2 minutes, API error rate above 1%, P95 above 500 ms, no active embedding generation, or a stalled index job.
- Logs: collect stdout/stderr with the deployment platform and redact credentials and document contents.
- Backups: daily PostgreSQL backups plus material-storage snapshots; test restoration quarterly.
- Ollama: pin model names, verify embedding dimensions after changes, and keep the previous model available during index rebuild.
- Release gate: CI green, migration backup complete, OpenAPI lint clean, smoke load test within thresholds, and rollback owner assigned.

## Oracle static site

`stu.zzzzcx.com` serves `~/site-deploy/current` on the Oracle host. Run `git pull`
in `~/site-deploy/source`. When `main` advances, the checkout's `post-merge` hook
runs the deployment. A pull that is already up to date has no release to build.
The `post-rewrite` hook also handles completed rebases.

The deployment stages a clean checkout, applies `~/site-deploy/workspace.patch`
while locally synchronized changes are pending upstream, and preserves the
host's account and comments frontend. It runs lint, type checking, tests, and a
production build before switching the Nginx release symlink. Build logs and
release directories are under `~/site-deploy/logs` and `~/site-deploy/releases`.
The existing API services and study files remain in `~/SDX123321.github.io`.

Course and replay annotations use the Rust API and PostgreSQL. Deploy the revised
API against the account database before publishing the frontend. On startup it
applies migration `202612040001_community_entries.sql`. Route `/api/community`,
`/api/community/*`, `/api/handshake`, and the native account endpoints under
`/api/auth`, `/api/me`, and `/api/study` to that same API. Keep the SPA fallback
for direct visits to shared links. The Oracle integration uses the built-in
account and course panel when the checkout includes them.

Retry the current revision with `~/site-deploy/bin/deploy`. If the workspace patch
conflicts with a future pull, regenerate it against the updated upstream branch
before retrying. To roll back, point `~/site-deploy/current` at a retained
release, then check `/deployment-revision.txt` and the application routes.

## 第三方登录

每个平台都可以单独启用。将对应的 `OAUTH_<平台>_CLIENT_ID` 和
`OAUTH_<平台>_CLIENT_SECRET` 写入受保护的服务环境，Oracle 使用
`/etc/exam-review.env`。将 `OAUTH_PUBLIC_ORIGIN` 设为站点的 HTTPS 源。
部署后端和前端后重启 API，账号中心会显示已配置的平台。

| 平台 | 后台配置 | Oracle 回调地址 |
| --- | --- | --- |
| Google | 创建网页应用 OAuth 客户端，配置同意屏幕和授权重定向 URI | `https://stu.zzzzcx.com/api/auth/oauth/google/callback` |
| X | 在开发者后台启用 OAuth 2.0，选择机密 Web 应用，允许 `tweet.read` 和 `users.read` | `https://stu.zzzzcx.com/api/auth/oauth/x/callback` |
| Telegram | 在 BotFather 的 Web Login 中登记站点和回调，使用默认 RS256 签名 | `https://stu.zzzzcx.com/api/auth/oauth/telegram/callback` |

把 `/api/auth/oauth/` 全部转发到 Rust API。OAuth 代理应避免记录回调的查询字符串。
单独验证每个平台的首次注册、再次登录和取消授权。成功授权后会回到发起登录的复习页。
同一个平台身份始终进入同一个账号。各平台身份分别注册，现有密码账号可继续使用。
