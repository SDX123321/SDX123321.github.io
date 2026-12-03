const STORAGE_KEY = 'site_turnstile_verified_until'
const VERIFICATION_TTL_MS = 12 * 60 * 60 * 1000

export function hasTurnstileVerification() {
  try {
    const expiresAt = Number(sessionStorage.getItem(STORAGE_KEY))
    if (Number.isFinite(expiresAt) && expiresAt > Date.now()) return true
    sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    // Storage can be unavailable in privacy mode.
  }
  return false
}

export function markTurnstileVerified() {
  try {
    sessionStorage.setItem(STORAGE_KEY, String(Date.now() + VERIFICATION_TTL_MS))
  } catch {
    // The current page remains unlocked even if the session cannot be persisted.
  }
}

export function clearTurnstileVerification() {
  try {
    sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    // Nothing else to clear.
  }
}

export { VERIFICATION_TTL_MS }
