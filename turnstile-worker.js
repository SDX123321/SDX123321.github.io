/**
 * Cloudflare Worker — Turnstile server-side validation endpoint.
 *
 * Deploy:  npx wrangler deploy
 * Usage:   GET  /config
 *          POST /verify  { "token": "<turnstile-response>" }
 * Env:     SECRET_KEY  — 通过 `wrangler secret put SECRET_KEY` 设置，不要硬编码
 *          SITE_KEY    — Turnstile sitekey，公开值，放在 wrangler.toml vars
 *          ALLOWED_HOSTNAMES — 可选，逗号分隔的允许域名
 */
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Cache-Control': 'no-store',
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return new Response(null, { headers: CORS })

    const pathname = new URL(request.url).pathname
    if (request.method === 'GET' && pathname.endsWith('/config')) {
      if (!env?.SITE_KEY) {
        return Response.json(
          { error: 'site_key_missing' },
          { status: 503, headers: CORS },
        )
      }
      return Response.json({ sitekey: env.SITE_KEY }, { headers: CORS })
    }

    if (request.method !== 'POST') {
      return Response.json({ success: false, error: 'method_not_allowed' }, { status: 405, headers: CORS })
    }

    const SECRET_KEY = env?.SECRET_KEY
    if (!SECRET_KEY) {
      // 缺少密钥时**拒绝**而非放行，避免 secret 配置遗漏变成"裸奔"
      return Response.json(
        { success: false, error: 'server_misconfigured' },
        { status: 500, headers: CORS }
      )
    }

    let body
    try {
      body = await request.json()
    } catch {
      return Response.json({ success: false, error: 'invalid_json' }, { status: 400, headers: CORS })
    }

    const { token } = body
    if (!token) {
      return Response.json({ success: false, error: 'missing_token' }, { status: 400, headers: CORS })
    }

    const formData = new FormData()
    formData.append('secret', SECRET_KEY)
    formData.append('response', token)
    formData.append('remoteip', request.headers.get('CF-Connecting-IP') || '')

    try {
      const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        body: formData,
      })
      const result = await res.json()

      const allowedHosts = String(env.ALLOWED_HOSTNAMES || '')
        .split(',')
        .map((host) => host.trim())
        .filter(Boolean)
      const hostnameAllowed =
        allowedHosts.length === 0 || allowedHosts.includes(String(result.hostname || ''))
      const actionAllowed =
        !result.action || !env.TURNSTILE_ACTION || result.action === env.TURNSTILE_ACTION
      const success = !!result.success && hostnameAllowed && actionAllowed

      return Response.json(
        {
          success,
          error: success
            ? null
            : result['error-codes']?.[0] ||
              (!hostnameAllowed ? 'hostname_not_allowed' : null) ||
              (!actionAllowed ? 'action_mismatch' : null),
        },
        { headers: CORS },
      )
    } catch {
      return Response.json(
        { success: false, error: 'upstream_error' },
        { status: 502, headers: CORS },
      )
    }
  },
}
