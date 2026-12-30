// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { loadCourseContent } from '../src/data/course-content'

describe('database textbook examples Ch7 & Ch8 aligned with original book numbering', () => {
  it('contains original textbook examples 7.1-7.3 and 8.1-8.14 with embedded book figures', async () => {
    const course = await loadCourseContent('database')
    expect(course).toBeDefined()
    const doc = new DOMParser().parseFromString(course!.html, 'text/html')

    // Ch7 textbook examples
    for (const id of ['ex-7-1-book', 'ex-7-2-book', 'ex-7-3-book']) {
      expect(doc.getElementById(id), id).not.toBeNull()
    }
    expect(doc.getElementById('ex-7-1-book')?.textContent).toContain('教师教学管理')
    expect(doc.getElementById('ex-7-2-book')?.textContent).toContain('视图集成')
    expect(doc.getElementById('ex-7-3-book')?.textContent).toContain('关系模型')

    // Ch8 all 14 textbook examples
    for (let n = 1; n <= 14; n++) {
      const el = doc.getElementById(`ex-8-${n}-book`)
      expect(el, `ex-8-${n}-book`).not.toBeNull()
      expect(el!.querySelector('h3')?.textContent).toContain(`例 8.${n}`)
    }
    // Ex 8.10 must target ClassAssess (not SC)
    expect(doc.getElementById('ex-8-10-book')?.innerHTML).toContain('ClassAssess')
    // Ex 8.11 uses CallableStatement
    expect(doc.getElementById('ex-8-11-book')?.innerHTML).toContain('CallableStatement')

    // Figures exist and have valid aria-labelledby figcaptions
    const imgs = doc.querySelectorAll<HTMLImageElement>('figure.book-example-figure img')
    expect(imgs.length).toBeGreaterThanOrEqual(15)
    for (const img of imgs) {
      expect(img.getAttribute('src')).toMatch(/^\/materials\/database\/book-examples\/.+\.png$/)
      const fig = img.closest('figure')!
      const cap = fig.querySelector('figcaption')!
      expect(cap.id).toBeTruthy()
      expect(fig.getAttribute('aria-labelledby')).toBe(cap.id)
    }

    // Nav includes new example groups for design and programming
    const designNav = course!.nav.find(n => n.id === 'design')
    const progNav = course!.nav.find(n => n.id === 'programming')
    expect(designNav?.children?.some(c => c.id === 'ch7-examples')).toBe(true)
    expect(progNav?.children?.some(c => c.id === 'ch8-examples')).toBe(true)
    expect(course!.nav).toHaveLength(10)
  })
})
