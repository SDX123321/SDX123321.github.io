// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { loadCourseContent } from '../src/data/course-content'
import { courses } from '../src/data/courses'

const COURSE_ID = 'software-engineering'

async function loadSoftwareEngineeringContent() {
  const content = await loadCourseContent(COURSE_ID)
  expect(content).toBeDefined()
  return content!
}

function parseHtml(html: string) {
  return new DOMParser().parseFromString(html, 'text/html')
}

function pageLabel(start: number, end: number) {
  return start === end ? `P${start}` : `P${start}–${end}`
}

describe('software engineering course', () => {
  it('is registered and loadable with navigation and stylesheet', async () => {
    const course = courses.find(({ id }) => id === COURSE_ID)
    expect(course).toMatchObject({
      id: COURSE_ID,
      name: '软件工程（双语）',
      shortName: '软工',
      icon: 'code',
    })

    const content = await loadSoftwareEngineeringContent()
    expect(content.name).toBe('软件工程（双语）')
    expect(content.nav).toHaveLength(18)
    expect(content.nav.map(({ id }) => id)).toContain('page-notes')
    expect(content.nav.map(({ id }) => id)).toContain('ppt-exercises')
    expect(content.stylesheet).toBeTypeOf('string')
  })

  it('expands the teaching chapters into a complete page-by-page ledger', async () => {
    const content = await loadSoftwareEngineeringContent()
    const document = parseHtml(content.html)
    const rows = Array.from(document.querySelectorAll<HTMLElement>('.se-page-row'))
    const expectedPages = [
      ...Array.from({ length: 266 }, (_, index) => index + 3),
      ...Array.from({ length: 26 }, (_, index) => index + 627),
    ]

    expect(rows).toHaveLength(292)
    const pages = rows.map((row) => Number(row.getAttribute('data-book-page')))
    expect(pages).toEqual(expectedPages)
    expect(new Set(pages).size).toBe(292)

    for (const row of rows) {
      const page = Number(row.getAttribute('data-book-page'))
      expect(row.id).toBe(`se-p${page}`)
      expect(row.querySelector('.se-page-number')?.textContent?.trim()).toBe(`P${page}`)
      expect(row.querySelector('.se-page-excerpt p')?.textContent?.trim().length).toBeGreaterThan(
        30,
      )
      expect(row.querySelector('.se-page-note')?.textContent?.trim().length).toBeGreaterThan(20)
      expect(row.querySelector('.se-page-copy')?.textContent).toContain('核心术语链')
    }

    expect(document.querySelector('#page-notes')).not.toBeNull()
    expect(content.html).not.toContain('<!-- COURSE_APPENDIX -->')
  })

  it('links every navigation item to an anchor and keeps toggle wiring valid', async () => {
    const content = await loadSoftwareEngineeringContent()
    const document = parseHtml(content.html)

    for (const link of content.nav) {
      expect(document.getElementById(link.id), link.id).not.toBeNull()
    }

    const toggles = Array.from(document.querySelectorAll<HTMLInputElement>('.se-ann-toggle'))
    const cards = Array.from(document.querySelectorAll<HTMLElement>('.se-book-card'))
    expect(toggles).toHaveLength(cards.length)

    const toggleIds = new Set<string>()
    for (const toggle of toggles) {
      const id = toggle.id
      expect(id).toBeTruthy()
      expect(toggleIds.has(id)).toBe(false)
      toggleIds.add(id)

      const card = toggle.nextElementSibling
      expect(card?.classList.contains('se-book-card')).toBe(true)
      expect(card?.querySelector(`label[for="${id}"]`)).not.toBeNull()
    }
  })

  it('uses only textbook page numbers and never exposes a PDF page', async () => {
    const content = await loadSoftwareEngineeringContent()
    expect(content.html).not.toMatch(/pdf/i)
    expect(content.html).not.toContain('data-pdf')
    expect(content.html).not.toMatch(/教材印刷页\s*\+\s*17/)
  })

  it('provides twenty chapter cards with two cards per teaching chapter', async () => {
    const content = await loadSoftwareEngineeringContent()
    const cards = Array.from(
      parseHtml(content.html).querySelectorAll<HTMLElement>('[data-kind="chapter"]'),
    )
    expect(cards).toHaveLength(20)

    const chapterCounts = new Map<number, number>()
    for (const card of cards) {
      const chapter = Number(card.getAttribute('data-chapter'))
      const bookStart = Number(card.getAttribute('data-book-start'))
      const bookEnd = Number(card.getAttribute('data-book-end'))

      expect([chapter, bookStart, bookEnd].every(Number.isInteger)).toBe(true)
      expect(bookStart).toBeLessThanOrEqual(bookEnd)
      expect(card.querySelector('.se-book-page')?.textContent?.trim()).toBe(
        pageLabel(bookStart, bookEnd),
      )
      expect(card.querySelector('.se-source-chip')?.textContent).toContain(`Ch${chapter}`)
      chapterCounts.set(chapter, (chapterCounts.get(chapter) ?? 0) + 1)
    }

    expect(Object.fromEntries(chapterCounts)).toEqual({
      1: 2,
      2: 2,
      3: 2,
      4: 2,
      5: 2,
      6: 2,
      7: 2,
      8: 2,
      9: 2,
      22: 2,
    })
  })

  it('maps six PPT exercises back to textbook pages with questions, annotations and answers', async () => {
    const content = await loadSoftwareEngineeringContent()
    const cards = Array.from(
      parseHtml(content.html).querySelectorAll<HTMLElement>('[data-kind="exercise"]'),
    )
    expect(cards).toHaveLength(6)

    const ranges = new Set<string>()
    for (const card of cards) {
      const bookStart = Number(card.getAttribute('data-book-start'))
      const bookEnd = Number(card.getAttribute('data-book-end'))
      expect(bookStart).toBeLessThanOrEqual(bookEnd)
      ranges.add(`${bookStart}-${bookEnd}`)

      expect(card.querySelector('.se-book-page')?.textContent?.trim()).toBe(
        pageLabel(bookStart, bookEnd),
      )
      expect(card.querySelector('.se-source-chip')?.textContent).toMatch(/PPT Ch/)
      expect(card.querySelector('.se-exam-question')?.textContent?.trim().length).toBeGreaterThan(
        20,
      )
      expect(card.querySelector('.se-book-text p')?.textContent?.trim().length).toBeGreaterThan(20)
      expect(card.querySelector('.se-margin-note')?.textContent?.trim().length).toBeGreaterThan(20)
      expect(card.querySelector('.se-exam-answer')?.textContent?.trim().length).toBeGreaterThan(20)
      expect(card.querySelector('.se-copy-line')?.textContent).toContain('核心术语链')
    }

    expect(ranges).toEqual(
      new Set(['28-28', '56-56', '179-180', '184-194', '629-638', '638-652']),
    )
  })

  it('adds PPT knowledge cards for all lecture chapters using textbook excerpts', async () => {
    const content = await loadSoftwareEngineeringContent()
    const document = parseHtml(content.html)
    const cards = Array.from(document.querySelectorAll<HTMLElement>('[data-kind="ppt"]'))
    expect(cards).toHaveLength(14)

    const chapters = new Set<number>()
    for (const card of cards) {
      const chapter = Number(card.getAttribute('data-chapter'))
      const bookStart = Number(card.getAttribute('data-book-start'))
      const bookEnd = Number(card.getAttribute('data-book-end'))
      chapters.add(chapter)
      expect(bookStart).toBeLessThanOrEqual(bookEnd)
      expect(card.querySelector('.se-book-page')?.textContent?.trim()).toBe(
        pageLabel(bookStart, bookEnd),
      )
      const focus = card.querySelector('.se-ppt-focus')?.textContent
      expect(focus).toContain(chapter === 4 ? '教材' : 'PPT')
      expect(card.querySelector('.se-book-text p')?.textContent?.trim().length).toBeGreaterThan(30)
      expect(card.querySelector('.se-margin-note')?.textContent?.trim().length).toBeGreaterThan(20)
      expect(card.querySelector('.se-copy-line')?.textContent).toContain('核心术语链')
    }

    expect([...chapters].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 22])
  })

  it('keeps the critical textbook page landmarks and source-boundary warnings', async () => {
    const content = await loadSoftwareEngineeringContent()
    for (const page of [
      'P28',
      'P56',
      'P137–139',
      'P179–180',
      'P184–194',
      'P189',
      'P629–638',
      'P638–652',
    ]) {
      expect(content.html).toContain(page)
    }
    expect(content.html).toContain('课件自编')
    expect(content.html).toContain('教材 P179–180')
    expect(content.html).toContain('consistency')
    expect(content.html).toContain('respect')
    expect(content.html).toContain('inclusion')
    expect(content.html).toContain('honesty')
    expect(content.html).not.toContain('fairness')
    expect(content.html).not.toContain('inclusiveness')
    expect(content.html).toContain('Ch4 的课件内容与 Ch1 完全相同')
    expect(content.html).toContain('教材 Ch4')
  })

  it('does not embed scanned pages or external textbook images', async () => {
    const content = await loadSoftwareEngineeringContent()
    const document = parseHtml(content.html)

    expect(document.querySelectorAll('img, picture, iframe, object, embed')).toHaveLength(0)
    expect(content.html).not.toMatch(/https?:\/\//)
    expect(content.html).not.toContain('r2.zzzzcx.cn')
  })
})
