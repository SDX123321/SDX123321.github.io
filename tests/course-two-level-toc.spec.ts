// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { loadCourseContent } from '../src/data/course-content'

const COURSES_WITH_CONTENT = [
  'probability',
  'os',
  'algorithm',
  'dsp',
  'marxism',
  'calculus',
  'maogai',
  'signals',
  'software-engineering',
  'graphics',
  'database',
  'image',
  'machine-learning',
]

describe('two-level TOC for every university course', () => {
  it.each(COURSES_WITH_CONTENT)('%s provides valid sub-directory entries', async (id) => {
    const course = await loadCourseContent(id)
    expect(course).toBeDefined()
    const groupsWithChildren = course!.nav.filter((link) => (link.children?.length ?? 0) > 0)
    expect(groupsWithChildren.length, `${id} groups with sub-topics`).toBeGreaterThanOrEqual(
      id === 'maogai' ? 1 : 2,
    )

    // Every nav anchor (parent or child) must exist in either initial DOM or lazy appendix.
    const doc = new DOMParser().parseFromString(course!.initialHtml || course!.html, 'text/html')
    for (const link of course!.nav) {
      const childFound = (link.children ?? []).every((c) => doc.getElementById(c.id))
      if (doc.getElementById(link.id) && childFound) continue
      // Allow appendix-located items (page-notes / se-pages-chX) to live in appendixHtml
      const appendixDoc = new DOMParser().parseFromString(course!.appendixHtml || '', 'text/html')
      expect(doc.getElementById(link.id) || appendixDoc.getElementById(link.id), `${id}#${link.id}`).not.toBeNull()
      for (const c of link.children ?? []) {
        expect(doc.getElementById(c.id) || appendixDoc.getElementById(c.id), `${link.id} -> ${c.id} (${c.label})`).not.toBeNull()
      }
    }
  })
})
