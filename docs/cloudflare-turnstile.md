# Cloudflare Turnstile 访问验证

网站在生产构建中启用 Turnstile 入口验证。验证通过后，当前浏览器会话在 12 小时内直接进入网站。

## 请求流程

1. 前端从 `/api/turnstile-verify/config` 获取公开 sitekey。
2. `TurnstileGate.vue` 加载 Cloudflare Turnstile 并显示人机验证。
3. 验证成功后，前端把 token 提交到 `/api/turnstile-verify`。
4. `turnstile-worker.js` 使用 `SECRET_KEY` 调用 Cloudflare `siteverify`。
5. 校验通过后写入 12 小时会话标记；验证失败或服务不可用时保持锁定。

## Cloudflare 资源

- Worker：`turnstile-verify`
- 路由：
  - `stu.zzzzcx.com/api/turnstile-verify*`
  - `web.zzzzcx.com/api/turnstile-verify*`
- Turnstile widget：`study-site-20261202`

公开 sitekey 写入 `wrangler.toml` 的 `[vars]`，服务端密钥只保存为 Worker secret：

```bash
npx wrangler secret put SECRET_KEY --name turnstile-verify
npx wrangler deploy
```

## 本地开发

`npm run dev` 默认跳过入口验证。需要联调验证门禁时：

```powershell
$env:VITE_TURNSTILE_FORCE='1'
npm run dev
```

生产构建始终启用门禁。也可通过 `VITE_TURNSTILE_SITE_KEY` 覆盖运行时从 Worker 获取的 sitekey。

## 安全边界

这是 Turnstile 人机验证入口，服务端会校验 token、hostname 和 action。它不是 Cloudflare Access，也不会阻止已知道静态资源 URL 的客户端直接请求资源；如需对全站资源做强制访问控制，应另行启用 Cloudflare Access 或 WAF 策略。
