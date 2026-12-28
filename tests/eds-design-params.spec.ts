import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('EDS "去 AI 味" design tokens and refinement rules', () => {
  const tokens = readFileSync('src/styles/eds-tokens.css', 'utf8')
  const refinement = readFileSync('src/styles/eds-refinement.css', 'utf8')
  const timeline = readFileSync('src/features/exam/ExamTimeline.vue', 'utf8')

  it('defines exact typography, 8px spacing and unified radius tokens', () => {
    for (const pair of [
      '--eds-type-h1: 32px',
      '--eds-type-h2: 24px',
      '--eds-type-lead: 18px',
      '--eds-type-body: 16px',
      '--eds-type-body-line: 1.75',
      '--eds-type-meta: 13px',
      '--eds-radius-ui: 8px',
      '--eds-reading-max-inline: 68ch',
    ]) {
      expect(tokens).toContain(pair)
    }
  })

  it('limits prose measure, removes glassmorphism, and guarantees 44px touch targets', () => {
    expect(refinement).toContain('max-width: var(--eds-reading-max-inline) !important')
    expect(refinement).toContain('backdrop-filter: none !important')
    expect(refinement).toContain('min-height: 44px !important')
    expect(refinement).toContain('padding-left: 16px !important')
  })

  it('removes linear infinite motion from exam timeline', () => {
    expect(timeline).not.toContain('linear infinite')
    expect(timeline).not.toContain('cubic-bezier(0.2, 0, 0, 1), eds-dash-move')
  })
})
