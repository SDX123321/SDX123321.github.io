const STORAGE_KEY = 'site_motion_intro_seen'
const INTRO_EVENT = 'ember:intro-ready'

export function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
  )
}

export function shouldPlayBootIntro() {
  if (prefersReducedMotion()) return false
  try {
    return sessionStorage.getItem(STORAGE_KEY) !== '1'
  } catch {
    return true
  }
}

export function markBootIntroSeen() {
  try {
    sessionStorage.setItem(STORAGE_KEY, '1')
  } catch {
    // The intro still completes; only the one-session memory is unavailable.
  }
}

export function announceIntroReady() {
  if (typeof document === 'undefined') return
  document.documentElement.dataset.introReady = 'true'
  window.dispatchEvent(new Event(INTRO_EVENT))
}

export function waitForIntroReady(callback: () => void) {
  if (document.documentElement.dataset.introReady === 'true') {
    callback()
    return () => {}
  }

  const handler = () => callback()
  window.addEventListener(INTRO_EVENT, handler, { once: true })
  return () => window.removeEventListener(INTRO_EVENT, handler)
}

export { INTRO_EVENT, STORAGE_KEY }
