import type { NavLink } from '../types/course'

const SKIP_HEADING_SELECTOR = '.course-replay-topics, .quiz-container, script, style'
const EXAMPLE_HEADING_SELECTOR = '.db-entry, .cg-entry, .se-book-card'
const MAX_AUTO_CHILDREN = 24

const labelCache = new Map<string, string>()
export function formatNavLabel(label: string): string {
  const hit = labelCache.get(label)
  if (hit !== undefined) return hit
  const clean = cleanNavLabel(label)
  if (labelCache.size > 2000) labelCache.clear()
  labelCache.set(label, clean)
  return clean
}

export function cleanNavLabel(raw: string): string {
  return raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([\da-f]+);/gi, (_, code: string) =>
      String.fromCodePoint(Number.parseInt(code, 16)),
    )
    .replace(/[\uFE0F\u200D]/g, '')
    .replace(/[\p{Extended_Pictographic}]/gu, '')
    .replace(/\s+/g, ' ')
    .replace(/^[·•\-—\s]+/, '')
    .replace(/^(\d+(?:\.\d+)*)(?=[\u4e00-\u9fff])/, '$1 ')
    .trim()
}

export function slugifyHeading(text: string, fallback: string): string {
  const cleaned = text
    .toLowerCase()
    .replace(/<[^>]+>/g, '')
    .replace(/\$/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 44)
  return cleaned || fallback
}

function uniqueId(base: string, used: Set<string>): string {
  let id = base || 'section'
  let n = 2
  while (used.has(id)) id = `${base}-${n++}`
  used.add(id)
  return id
}

function isSkippableHeading(el: Element): boolean {
  if (el.closest(SKIP_HEADING_SELECTOR)) return true
  const text = cleanNavLabel(el.textContent ?? '')
  return !text || /评论区$/.test(text)
}

/**
 * Ensures every content h2/h3 (and target card containers) has a unique anchor id.
 * If an h2 sits inside an already-identified section wrapper (e.g. div#ch1),
 * the wrapper id is used as the chapter anchor so legacy #ch1 links keep working.
 */
export function prepareNavAnchors(doc: Document): Map<HTMLHeadingElement, string> {
  const used = new Set<string>()
  doc.querySelectorAll<HTMLElement>('[id]').forEach((el) => {
    if (el.id) used.add(el.id)
  })

  const headingAnchor = new Map<HTMLHeadingElement, string>()
  let counter = 0

  const ensureElementId = (el: HTMLElement, text: string): string => {
    if (el.id) return el.id
    const id = uniqueId(slugifyHeading(text, `topic-${++counter}`), used)
    el.id = id
    return id
  }

  doc.querySelectorAll<HTMLHeadingElement>('h2, h3, h4').forEach((heading) => {
    if (isSkippableHeading(heading)) return
    const text = cleanNavLabel(heading.textContent ?? '')

    if (heading.tagName === 'H3') {
      const card = heading.closest<HTMLElement>(
        'article.cg-entry[id], article.se-book-card[id], section.se-page-chapter[id]',
      )
      if (card && card.id) {
        headingAnchor.set(heading, card.id)
        return
      }
    }

    if (heading.id) {
      headingAnchor.set(heading, heading.id)
      return
    }

    const wrapper =
      heading.tagName === 'H2' ? heading.parentElement?.closest<HTMLElement>('[id]') : null
    if (
      wrapper &&
      wrapper !== heading &&
      wrapper.tagName !== 'BODY' &&
      wrapper.tagName !== 'HTML' &&
      !wrapper.classList.contains('course-content') &&
      (wrapper.matches('section[id], div.section[id]') || wrapper.id.length < 32) &&
      wrapper.contains(heading)
    ) {
      headingAnchor.set(heading, wrapper.id)
      return
    }

    headingAnchor.set(heading, ensureElementId(heading, text))
  })

  // Give parallel-display cards (examples, graphics entries, quizzes) unique anchors
  doc
    .querySelectorAll<HTMLElement>(
      '.db-entry, .cg-entry, .se-book-card, .quiz-container[data-correct], .quiz-container[data-type]',
    )
    .forEach((card) => {
      if (card.closest('.course-replay-topics, script, style')) return
      if (card.id) return
      const titleEl = card.querySelector<HTMLElement>('.quiz-q, h3, h4, .se-exam-question')
      const rawTitle = cleanNavLabel(titleEl?.textContent ?? '').slice(0, 40)
      const slug = 'card-' + slugifyHeading(rawTitle, 'item')
      card.id = uniqueId(slug, used)
      if (rawTitle) card.dataset.tocCardLabel = rawTitle
    })

  return headingAnchor
}

function belongsToSection(
  el: HTMLElement,
  h2: HTMLHeadingElement,
  nextH2: HTMLHeadingElement | undefined,
  _doc?: Document,
): boolean {
  if (el === h2 || (nextH2 && el === nextH2)) return false
  const afterStart = Boolean(h2.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING)
  if (!afterStart) return false
  if (!nextH2) return true
  return Boolean(el.compareDocumentPosition(nextH2) & Node.DOCUMENT_POSITION_FOLLOWING)
}

function elementInScope(
  anchorId: string,
  h2: HTMLHeadingElement,
  nextH2: HTMLHeadingElement | undefined,
  doc: Document,
): HTMLElement | null {
  const el = doc.getElementById(anchorId)
  if (!el) return null
  if (!belongsToSection(el, h2, nextH2, doc)) return null
  return el
}

interface ChildCandidate {
  id: string
  label: string
  pos: number
}

function collectSectionChildren(
  h2: HTMLHeadingElement,
  nextH2: HTMLHeadingElement | undefined,
  doc: Document,
  curatedChildren: NavLink[],
  used: Set<string>,
): NavLink[] {
  const allInScope = <T extends HTMLElement>(selector: string) =>
    Array.from(doc.querySelectorAll<T>(selector)).filter((el) =>
      belongsToSection(el, h2, nextH2, doc),
    )

  const result: NavLink[] = []
  const usedIds = new Set<string>()
  const pushChild = (id: string, label: string) => {
    const clean = cleanNavLabel(label)
    if (!clean || usedIds.has(id) || result.length >= MAX_AUTO_CHILDREN) return
    usedIds.add(id)
    result.push({ id, label: clean })
  }

  for (const child of curatedChildren) {
    if (elementInScope(child.id, h2, nextH2, doc)) pushChild(child.id, child.label)
  }

  const candidates: ChildCandidate[] = []
  let order = 0

  const h3s = allInScope<HTMLHeadingElement>('h3').filter(
    (el) => !isSkippableHeading(el) && !el.closest('article.db-entry') && el.closest('h3') === el,
  )

  for (const h3 of h3s) {
    const card = h3.closest<HTMLElement>(
      'article.cg-entry[id], article.se-book-card[id], section.se-page-chapter[id], .card[id], [data-toc-anchor]',
    )
    const target = card ?? h3
    if (!target.id)
      target.id = uniqueId(slugifyHeading(cleanNavLabel(h3.textContent ?? ''), 'topic'), used)
    candidates.push({
      id: target.id,
      label: cleanNavLabel(h3.textContent ?? ''),
      pos: order++,
    })
  }

  // Parallel example blocks (.db-entry): include concise example titles in sub-TOC
  const exampleCards = allInScope<HTMLElement>('article.db-entry[id], div.db-entry[id]').filter(
    (el) => !el.classList.contains('se-book-card'),
  )
  for (const card of exampleCards) {
    const h3 = card.querySelector<HTMLElement>(':scope > .db-entry-head h3, :scope > h3, h3')
    if (!h3) continue
    let label = cleanNavLabel(h3.textContent ?? '')
    // Keep concise label (strip long parenthetical lecture-note tails)
    label = label.replace(/（(?:录音|课本|教材|习题)[^）]*）/g, '').trim()
    if (label.length > 32) label = label.slice(0, 32) + '…'
    candidates.push({ id: card.id, label, pos: order++ })
  }

  // Soft-eng book cards not already covered by curated subtopics (e.g. remaining PPT cards)
  const bookCards = allInScope<HTMLElement>('article.se-book-card[id]')
  for (const card of bookCards) {
    const title =
      card.querySelector<HTMLElement>('.se-card-title, h3, h4')?.textContent ??
      card.querySelector<HTMLElement>('.se-book-page')?.textContent ??
      card.id
    candidates.push({ id: card.id, label: cleanNavLabel(title), pos: order++ })
  }

  // SE appendix chapter sections (292-page ledger)
  const pageChapters = allInScope<HTMLElement>('section.se-page-chapter[id]')
  for (const sec of pageChapters) {
    const title = sec.querySelector<HTMLElement>('h3')?.textContent ?? sec.id
    candidates.push({ id: sec.id, label: cleanNavLabel(title), pos: order++ })
  }

  // Mapping tables (textbook map / PPT map): one sub-entry per chapter row
  if (result.length === 0 && candidates.length === 0) {
    const rows = allInScope<HTMLTableRowElement>('table.se-map-table tbody tr')
    rows.forEach((row, index) => {
      const firstCell = cleanNavLabel(row.querySelector('td')?.textContent ?? '')
      const chapterNo = firstCell.match(/Ch\s*(\d+)/i)?.[1] ?? String(index + 1)
      const anchorId = row.id || uniqueId(`${h2.id}-ch${chapterNo}`, used)
      row.id = anchorId
      candidates.push({
        id: anchorId,
        label: firstCell ? `${firstCell} 页码与重点` : `条目 ${index + 1}`,
        pos: index,
      })
    })
  }

  // Fallback A: h4 card headings (e.g. exam-intel key reminders)
  if (result.length === 0 && candidates.length === 0) {
    const h4s = allInScope<HTMLHeadingElement>('h4').filter((el) => !isSkippableHeading(el))
    h4s.forEach((h4, index) => {
      if (!h4.id)
        h4.id = uniqueId(slugifyHeading(cleanNavLabel(h4.textContent ?? ''), `note-${index}`), used)
      candidates.push({ id: h4.id, label: cleanNavLabel(h4.textContent ?? ''), pos: index })
    })
  }

  // Fallback B: quiz items or standalone cards (drills, maogai materials)
  if (result.length === 0 && candidates.length === 0) {
    const boxes = allInScope<HTMLElement>('.quiz-container, .card').filter((el) =>
      el.querySelector('.quiz-q, .card-title'),
    )
    boxes.slice(0, 12).forEach((box, index) => {
      const labelSource = box.querySelector<HTMLElement>('.card-title, .quiz-q')
      const raw = cleanNavLabel(labelSource?.textContent ?? `练习 ${index + 1}`)
      const label = raw.length > 30 ? `${raw.slice(0, 30)}…` : raw
      if (!box.id) box.id = uniqueId(`${h2.id}-item-${index + 1}`, used)
      candidates.push({ id: box.id, label, pos: index })
    })
  }

  candidates.sort((a, b) => a.pos - b.pos)
  for (const c of candidates) pushChild(c.id, c.label)

  return result
}

function matchCuratedForH2(
  h2: HTMLHeadingElement,
  anchorId: string,
  curated: NavLink[],
  usedCurated: Set<string>,
): NavLink | undefined {
  const byId = curated.find(
    (link) => !usedCurated.has(link.id) && (link.id === anchorId || link.id === h2.id),
  )
  if (byId) return byId

  // Wrapper id match (e.g. h2 inside div#ch2 or next to div#exam-info)
  const wrapper = h2.parentElement?.closest<HTMLElement>('[id]')
  if (wrapper) {
    const byWrapper = curated.find((link) => !usedCurated.has(link.id) && link.id === wrapper.id)
    if (byWrapper) return byWrapper
  }

  // Next-element / previous banner wrapper match (e.g. #exam-info div before first h2)
  const prev = h2.previousElementSibling
  if (prev && prev.id) {
    const byPrev = curated.find((link) => !usedCurated.has(link.id) && link.id === prev.id)
    if (byPrev) return byPrev
  }
  void curated
  return undefined
}

/**
 * Builds a complete two-level navigation tree for ANY course from its real DOM
 * headings, preserving hand-curated keywords/labels/children where present and
 * auto-filling missing chapters and sub-sections with valid anchor IDs.
 */
export function buildCourseNav(curated: NavLink[], doc: Document): NavLink[] {
  prepareNavAnchors(doc)

  const usedIds = new Set<string>()
  doc.querySelectorAll<HTMLElement>('[id]').forEach((el) => {
    if (el.id) usedIds.add(el.id)
  })

  const h2s = Array.from(doc.querySelectorAll<HTMLHeadingElement>('h2')).filter(
    (el) => !isSkippableHeading(el),
  )

  const usedCurated = new Set<string>()
  const result: NavLink[] = []

  // Pre-chapter h3s / banners before the first h2 (e.g. exam-info banner, review reminders)
  const firstH2 = h2s[0]
  const preH3s = Array.from(doc.querySelectorAll<HTMLHeadingElement>('h3')).filter((h3) => {
    if (
      isSkippableHeading(h3) ||
      h3.closest(EXAMPLE_HEADING_SELECTOR) ||
      h3.closest('.card-header')
    )
      return false
    if (!firstH2) return true
    return Boolean(h3.compareDocumentPosition(firstH2) & Node.DOCUMENT_POSITION_FOLLOWING)
  })

  const preChapterChildren: NavLink[] = []
  const preChapterIds: string[] = []
  if (preH3s.length) {
    for (const h3 of preH3s) {
      if (!h3.id)
        h3.id = uniqueId(slugifyHeading(cleanNavLabel(h3.textContent ?? ''), 'info'), usedIds)
      if (preChapterChildren.some((c) => c.id === h3.id)) continue
      preChapterChildren.push({ id: h3.id, label: cleanNavLabel(h3.textContent ?? '') })
    }
    const examBanner = preH3s[0].closest<HTMLElement>('[id]')
    if (examBanner && examBanner.id && !preChapterChildren.some((c) => c.id === examBanner.id)) {
      preChapterIds.unshift(examBanner.id)
    }
  }

  h2s.forEach((h2, index) => {
    const nextH2 = h2s[index + 1]
    const anchorId =
      h2.id ||
      uniqueId(slugifyHeading(cleanNavLabel(h2.textContent ?? ''), `chapter-${index + 1}`), usedIds)
    if (!h2.id) h2.id = anchorId

    const matched = matchCuratedForH2(h2, anchorId, curated, usedCurated)
    if (matched) usedCurated.add(matched.id)

    const label = matched ? cleanNavLabel(matched.label) : cleanNavLabel(h2.textContent ?? '')
    // Prefer concise curated labels, but never drop chapter scope for generic labels
    const children = collectSectionChildren(h2, nextH2, doc, matched?.children ?? [], usedIds)
    if (index === 0 && preChapterChildren.length) {
      const existing = new Set(children.map((c) => c.id))
      children.unshift(...preChapterChildren.filter((c) => !existing.has(c.id)))
    }

    result.push({
      id: anchorId,
      label,
      ...(matched?.keywords ? { keywords: matched.keywords } : {}),
      ...(children.length ? { children } : {}),
    })
  })

  // Place remaining curated links into their owning chapter by document position;
  // only true standalone top-level sections (not already covered by an h2) become new groups.
  for (const link of curated) {
    if (usedCurated.has(link.id) || result.some((item) => item.id === link.id)) continue
    const el = doc.getElementById(link.id)
    if (!el) continue
    const isHeading2 =
      el.tagName === 'H2' || Boolean(el.querySelector(':scope > .section-header > h2, h2'))
    if (isHeading2 || el.tagName === 'H1' || el.classList.contains('exam-banner')) continue

    // Find owning h2 group by document order
    const ownerIndex = h2s.reduce((acc, h2, idx) => {
      return h2.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING ? idx : acc
    }, -1)

    const validChildren = (link.children ?? []).filter((c) => doc.getElementById(c.id))
    const childEntry: NavLink = {
      id: link.id,
      label: cleanNavLabel(link.label),
      ...(validChildren.length ? { children: validChildren } : {}),
    }

    const ownerGroup = ownerIndex >= 0 ? result.find((g) => g.id === h2s[ownerIndex].id) : undefined
    if (ownerGroup) {
      ownerGroup.children ??= []
      if (!ownerGroup.children.some((c) => c.id === childEntry.id)) {
        ownerGroup.children.push(childEntry)
        // Sort owner children by document position so subtopics stay in reading order
        ownerGroup.children.sort((a, b) => {
          const ea = doc.getElementById(a.id)
          const eb = doc.getElementById(b.id)
          if (!ea || !eb || ea === eb) return 0
          return ea.compareDocumentPosition(eb) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
        })
      }
    } else if (ownerIndex === -1) {
      // Before first h2 (e.g. #ch1 on <h1>): merge into first group as a sub-entry
      const first = result[0]
      if (first) {
        first.children ??= []
        first.children.unshift(childEntry)
      }
    }
  }

  return result
}
