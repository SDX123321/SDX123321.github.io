import { afterEach, describe, expect, it, vi } from 'vitest'
import worker from '../turnstile-worker.js'

const env = {
  SITE_KEY: 'test-site-key',
  SECRET_KEY: 'test-secret',
  ALLOWED_HOSTNAMES: 'stu.zzzzcx.com,web.zzzzcx.com',
  TURNSTILE_ACTION: 'site-entry',
}

function postToken(token = 'valid-token') {
  return new Request('https://stu.zzzzcx.com/api/turnstile-verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token }),
  })
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('turnstile worker', () => {
  it('exposes the public sitekey without caching', async () => {
    const response = await worker.fetch(
      new Request('https://stu.zzzzcx.com/api/turnstile-verify/config'),
      env,
    )
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('no-store')
    await expect(response.json()).resolves.toEqual({ sitekey: 'test-site-key' })
  })

  it('fails closed when the server secret is missing', async () => {
    const response = await worker.fetch(postToken(), { ...env, SECRET_KEY: '' })
    expect(response.status).toBe(500)
    await expect(response.json()).resolves.toMatchObject({
      success: false,
      error: 'server_misconfigured',
    })
  })

  it('rejects a missing token', async () => {
    const response = await worker.fetch(postToken(''), env)
    expect(response.status).toBe(400)
    await expect(response.json()).resolves.toMatchObject({
      success: false,
      error: 'missing_token',
    })
  })

  it('accepts a valid token for an allowed hostname and action', async () => {
    const upstream = vi.fn().mockResolvedValue(
      Response.json({
        success: true,
        hostname: 'stu.zzzzcx.com',
        action: 'site-entry',
      }),
    )
    vi.stubGlobal('fetch', upstream)

    const response = await worker.fetch(postToken(), env)
    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toMatchObject({ success: true, error: null })
    expect(upstream).toHaveBeenCalledOnce()
  })

  it('rejects a token issued for another hostname', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        Response.json({
          success: true,
          hostname: 'attacker.example',
          action: 'site-entry',
        }),
      ),
    )

    const response = await worker.fetch(postToken(), env)
    await expect(response.json()).resolves.toMatchObject({
      success: false,
      error: 'hostname_not_allowed',
    })
  })

  it('rejects a token with an unexpected action', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        Response.json({
          success: true,
          hostname: 'stu.zzzzcx.com',
          action: 'other-action',
        }),
      ),
    )

    const response = await worker.fetch(postToken(), env)
    await expect(response.json()).resolves.toMatchObject({
      success: false,
      error: 'action_mismatch',
    })
  })
})
