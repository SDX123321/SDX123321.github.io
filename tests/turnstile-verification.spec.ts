// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import {
  clearTurnstileVerification,
  hasTurnstileVerification,
  markTurnstileVerified,
  VERIFICATION_TTL_MS,
} from '../src/features/security/verificationSession'

describe('Turnstile verification session', () => {
  beforeEach(() => {
    sessionStorage.clear()
  })

  it('records a verification for the current browser session', () => {
    expect(hasTurnstileVerification()).toBe(false)
    markTurnstileVerified()
    expect(hasTurnstileVerification()).toBe(true)
    expect(Number(sessionStorage.getItem('site_turnstile_verified_until'))).toBeGreaterThan(
      Date.now() + VERIFICATION_TTL_MS - 5_000,
    )
  })

  it('expires stale verification records', () => {
    sessionStorage.setItem('site_turnstile_verified_until', String(Date.now() - 1))
    expect(hasTurnstileVerification()).toBe(false)
    expect(sessionStorage.getItem('site_turnstile_verified_until')).toBeNull()
  })

  it('can clear the verification explicitly', () => {
    markTurnstileVerified()
    clearTurnstileVerification()
    expect(hasTurnstileVerification()).toBe(false)
  })
})
