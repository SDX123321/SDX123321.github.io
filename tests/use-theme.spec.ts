// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

describe('theme persistence', () => {
  beforeEach(() => {
    vi.resetModules()
    localStorage.clear()
    document.head.innerHTML = '<meta name="theme-color" content="#f4f1e9" />'
  })

  afterEach(() => {
    localStorage.clear()
    document.head.innerHTML = ''
  })

  it('keeps the existing site_theme key and updates the browser theme color', async () => {
    localStorage.setItem('site_theme', 'dark')
    const { useTheme } = await import('../src/composables/useTheme')
    const theme = useTheme()

    expect(theme.theme.value).toBe('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.content).toBe(
      '#171715',
    )

    theme.setTheme('light')

    expect(localStorage.getItem('site_theme')).toBe('light')
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.content).toBe(
      '#f4f1e9',
    )
  })
})
