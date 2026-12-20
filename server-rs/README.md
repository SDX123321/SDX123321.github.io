# Rust API 服务

`server-rs` 使用 `axum + tokio + sqlx + deadpool-redis + tower-http` 重写原 Express API，默认监听 `127.0.0.1:8787`，保持前端 `VITE_API_BASE_URL || http://127.0.0.1:8787` 的访问方式不变。

## 环境变量

- `DATABASE_URL`：PostgreSQL 连接串，默认 `postgres://postgres:postgres@127.0.0.1:5432/exam_review`。
- `API_PORT`：API 端口，默认 `8787`。
- `CLIENT_ORIGIN`：允许携带 cookie 的前端源，默认 `http://127.0.0.1:4173`。
- `REDIS_URL`：可选 Redis 缓存地址。Redis 不可用时会静默降级到 PostgreSQL。
- `LOCAL_MODEL_URL`：题解补全 CLI 的 OpenAI-compatible 服务地址，默认 `http://127.0.0.1:11434/v1`。
- `LOCAL_MODEL_NAME`：题解补全 CLI 的模型名，默认 `local-gaokao-solver`。

## 常用命令

```bash
npm run api
npm run api:js
npm run gaokao:enrich -- --dry-run --limit 20
npm run gaokao:enrich -- --limit 50
```

`api` 和 `api:rust` 启动 Rust 服务；`api:js` 保留原 Express 服务作为短期回退。`gaokao:enrich` 会遍历已有标准答案但缺少有效题解的题目，生成分步骤解析或标记为 `needs_review`。

## 兼容接口

- `GET /api/gaokao/summary`
- `GET /api/gaokao/subjects`
- `GET /api/gaokao/questions`
- `POST /api/gaokao/attempts`
- `GET /api/gaokao/weaknesses`
- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/me`
- `PATCH /api/me`：更新公开昵称，空字符串恢复显示用户名。
- `POST /api/me/password`：修改密码，结束该账号的其他登录会话。
- `GET /api/me/stats`
- `POST /api/me/import-local`
- `POST /api/study/event`

`/api/gaokao/questions` 支持 `subject`、`year`、`difficulty`、`quality`、`sourceType`、`hasSolution`、`solutionStatus`、`cursor`、`limit`，返回 `{ questions, pageInfo }`，并保留顶层 `questions` 字段兼容旧前端解析。

## 课程批注与评论

请求沿用 `POST /api/handshake` 发放的 `X-API-Key`。新增、编辑、删除和读取个人列表还需要账号会话。

- `GET /api/community?resource=course/os` 读取当前页面可见的条目，`parent=<id>` 读取回复，`mine=true` 读取个人条目。响应提供 `entries` 和用于下一页 `before` 参数的 `next`。
- `POST /api/community` 接收 `resource`、`body`、`isPublic`，可带 `anchor` 保存批注，或带 `parentId` 回复公开条目。录播资源使用 `replay/<id>`。
- `GET /api/community/:id` 读取可见条目。`PATCH` 接收 `body` 和 `isPublic`，条目作者可更新内容或批注可见性。`DELETE` 同时删除条目和它的回复。
