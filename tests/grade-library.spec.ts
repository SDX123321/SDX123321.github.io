import { describe, expect, it } from 'vitest'
import { courses } from '../src/data/courses'
import { loadCourseContent } from '../src/data/course-content'

const NEW_COURSE_IDS = [
  'discrete',
  'data-structures',
  'computer-organization',
  'computer-networks',
  'university-physics',
  'physics-lab',
  'modern-history',
  'cet6',
  'culture',
] as const

describe('grade materials integrated as homepage courses', () => {
  it('registers the new subjects directly in the main courses list (not a separate portal)', () => {
    for (const id of NEW_COURSE_IDS) {
      const course = courses.find((item) => item.id === id)
      expect(course, id).toBeDefined()
      expect(course!.nav.length).toBeGreaterThanOrEqual(2)
    }
    expect(courses.some((c) => c.id === 'grade-library')).toBe(false)
  })

  it.each(NEW_COURSE_IDS)(
    'loads %s with valid two-level TOC anchors and public file links',
    async (id) => {
      const content = await loadCourseContent(id)
      expect(content).toBeDefined()
      const doc = new DOMParser().parseFromString(content!.html, 'text/html')
      for (const link of content!.nav) {
        expect(doc.getElementById(link.id), `${id}#${link.id}`).not.toBeNull()
        for (const child of link.children ?? []) {
          expect(doc.getElementById(child.id), `${id}#${child.id}`).not.toBeNull()
        }
      }
      const links = doc.querySelectorAll<HTMLAnchorElement>(
        'a[href^="https://r2.zzzzcx.cn/files/grade-materials/"]',
      )
      expect(links.length).toBeGreaterThan(0)
    },
  )

  it('merges supplements into calculus, signals and os and embeds CET-6 audio players', async () => {
    const calculus = await loadCourseContent('calculus')
    expect(calculus!.html).toContain('calculus-slides-supplement')
    const signals = await loadCourseContent('signals')
    expect(signals!.html).toContain('signals-papers-supplement')
    const os = await loadCourseContent('os')
    expect(os!.html).toContain('os-linux-supplement')

    const cet6 = await loadCourseContent('cet6')
    const doc = new DOMParser().parseFromString(cet6!.html, 'text/html')
    expect(doc.querySelectorAll('audio[controls]').length).toBe(9)
  })
})
