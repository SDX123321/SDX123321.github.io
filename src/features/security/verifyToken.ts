/**
 * Call the Turnstile Worker to verify a token server-side.
 *
 * 安全策略：
 *   - Worker 不可达时**拒绝**验证，不再客户端兜底放行
 *   - 任意 token 字符串不会被当作有效
 *
 * @param token Turnstile response token
 */
const WORKER_URL = '/api/turnstile-verify' // proxied via Cloudflare; change to your worker URL if different

export interface TurnstileVerification {
  success: boolean
  error?: string
}

export async function verifyTurnstileToken(token: string): Promise<TurnstileVerification> {
  try {
    const res = await fetch(WORKER_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    })
    const data = (await res.json().catch(() => null)) as TurnstileVerification | null
    if (!res.ok) return { success: false, error: data?.error || `http_${res.status}` }
    return { success: !!data?.success, error: data?.error }
  } catch {
    // Worker 不可达 —— 安全失败，拒绝放行
    return { success: false, error: 'network_error' }
  }
}
