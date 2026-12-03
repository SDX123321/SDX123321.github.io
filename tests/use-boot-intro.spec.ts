// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  markBootIntroSeen,
  prefersReducedMotion,
  shouldPlayBootIntro,
  STORAGE_KEY,
} from '../src/composables/useBootIntro'

describe('boot intro session policy', () => {
  beforeEach(() => {
    sessionStorage.clear()
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: false })))
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    sessionStorage.clear()
  })

  it('plays once on the first entry and stays quiet after the session marker is stored', () => {
    expect(shouldPlayBootIntro()).toBe(true)
    markBootIntroSeen()
    expect(sessionStorage.getItem(STORAGE_KEY)).toBe('1')
    expect(shouldPlayBootIntro()).toBe(false)
  })

  it('never plays when reduced motion is requested', () => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: true })))
    expect(prefersReducedMotion()).toBe(true)
    expect(shouldPlayBootIntro()).toBe(false)
  })
})
