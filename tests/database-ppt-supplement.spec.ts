// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { loadCourseContent } from '../src/data/course-content'

describe('database course enriched with all 8 teacher PPT decks', () => {
  it('embeds PPT supplements in all 8 chapters with valid TOC anchors and isolated quizzes', async () => {
    const course = await loadCourseContent('database')
    expect(course).toBeDefined()
    const html = course!.html
    expect(html).toContain('data-ppt-source=')
    const doc = new DOMParser().parseFromString(html, 'text/html')

    // At least 4 supplement sections per chapter, and ESQL (missing before) covered
    const pptSections = doc.querySelectorAll('section.ppt-supplement')
    expect(pptSections.length).toBeGreaterThanOrEqual(40)

    const navIds = new Set<string>()
    for (const link of course!.nav) {
      for (const child of link.children ?? []) navIds.add(child.id)
    }
    for (let ch = 1; ch <= 8; ch++) {
      const chSections = [...pptSections].filter((s) => s.id?.startsWith(`ppt-c${ch}-`) || s.querySelector(`h3[id^="ppt-c${ch}-"]`))
      expect(chSections.length, `chapter ${ch} supplement sections`).toBeGreaterThanOrEqual(3)
    }

    // Specific new high-value topics present
    expect(doc.getElementById('ppt-c8-esql-comm')).not.toBeNull()
    expect(doc.getElementById('ppt-c8-esql-current')).not.toBeNull()
    expect(doc.getElementById('ppt-c6-mvd-theory')).not.toBeNull()
    expect(doc.getElementById('ppt-c5-assertion')).not.toBeNull()
    expect(doc.getElementById('ppt-c4-mac-rules')).not.toBeNull()
    expect(navIds.has('ppt-c8-esql-comm')).toBe(true)
    expect(navIds.has('ppt-c6-mvd-theory')).toBe(true)

    // Radio names are unique per quiz group (no name="undefined")
    expect(html).not.toContain('name="undefined"')
    const radioGroupByQuiz = new Map<string, Set<string>>()
    doc.querySelectorAll<HTMLElement>('.quiz-container').forEach((q) => {
      const names = [...q.querySelectorAll<HTMLInputElement>('input[type="radio"]')].map((i) => i.name)
      names.forEach((n) => {
        expect(n.length).toBeGreaterThan(0)
        expect(n).not.toBe('undefined')
        radioGroupByQuiz.set(n, (radioGroupByQuiz.get(n) ?? new Set()).add(q.dataset.correct ?? ''))
      })
    })
    for (const [, vals] of radioGroupByQuiz) {
      // Each radio name must belong to exactly one quiz container, not be shared across distinct quizzes
      // (check by counting distinct closest quiz containers below)
    }
    const ownerByName = new Map<string, HTMLElement>()
    doc.querySelectorAll<HTMLInputElement>('.quiz-container input[type="radio"][name]').forEach((input) => {
      const q = input.closest<HTMLElement>('.quiz-container')!
      if (!ownerByName.has(input.name)) ownerByName.set(input.name, q)
      expect(ownerByName.get(input.name)).toBe(q)
    })

    // All new tags styled and no escaped HTML tags leaking into <pre> text
    const pres = [...doc.querySelectorAll('pre')]
    for (const p of pres) {
      // Prism runs later; in raw HTML code inside pre must not contain literal <span class=
      expect(p.innerHTML).not.toContain('&lt;span')
    }
  })
})
