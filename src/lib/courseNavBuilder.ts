import type { NavLink } from '../types/course'

const SKIP_HEADING_SELECTOR = '.course-replay-topics, .quiz-container, script, style'
const EXAMPLE_HEADING_SELECTOR = '.db-entry, .cg-entry, .se-book-card'
const MAX_AUTO_CHILDREN = 80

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
    .replace(/\$\$?([^$]+?)\$\$?/g, (_, expr: string) => plainMathLabel(expr))
    .replace(/[\uFE0F\u200D]/g, '')
    .replace(/[\p{Extended_Pictographic}]/gu, '')
    .replace(/\s+/g, ' ')
    .replace(/^[·•\-—\s]+/, '')
    .replace(/^(\d+(?:\.\d+)*)(?=[\u4e00-\u9fff])/, '$1 ')
    .trim()
}

function plainMathLabel(expr: string): string {
  let s = expr
  s = s.replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '$1/$2')
  s = s
    .replace(/\\Delta\b/g, 'Δ')
    .replace(/\\beta\b/g, 'β')
    .replace(/\\theta\b/g, 'θ')
    .replace(/\\lambda\b/g, 'λ')
  s = s
    .replace(/\\triangle\b/g, '△')
    .replace(/\\circ\b/g, '°')
    .replace(/\\times\b/g, ' × ')
  s = s
    .replace(/\\le\b/g, '≤')
    .replace(/\\ge\b/g, '≥')
    .replace(/\\ne\b/g, '≠')
  s = s.replace(/\\[a-zA-Z]+\s*/g, '')
  s = s.replace(/[{}\\]/g, '')
  return s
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

function isExampleCardElement(el: Element): el is HTMLElement {
  return (
    el instanceof HTMLElement &&
    (el.matches('article.db-entry, div.db-entry, article.se-book-card, article.cg-entry') ||
      (el.matches('.card[id], .card') &&
        Boolean(el.querySelector('.card-title, h3')) &&
        !el.classList.contains('stat-card') &&
        !el.closest('.stats, .quiz-container')))
  )
}

function exampleCardLabel(card: HTMLElement): string {
  const raw =
    card.querySelector<HTMLElement>(
      ':scope > .db-entry-head h3, :scope > h3, .se-card-title, .card-title, h3, h4',
    )?.textContent ??
    card.dataset.tocCardLabel ??
    card.id
  let label = cleanNavLabel(raw)
    .replace(/【[^】]{6,}】/g, '')
    .replace(/（(?:录音|课本|教材|习题)[^）]*）/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  if (label.length > 30) label = label.slice(0, 30) + '…'
  return label
}

function belongsToScope(
  el: HTMLElement,
  h2: HTMLHeadingElement,
  nextH2?: HTMLHeadingElement,
): boolean {
  if (el === h2 || (nextH2 && el === nextH2)) return false
  if (!(h2.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING)) return false
  if (!nextH2) return true
  return Boolean(el.compareDocumentPosition(nextH2) & Node.DOCUMENT_POSITION_FOLLOWING)
}

function collectSectionChildren(
  h2: HTMLHeadingElement,
  nextH2: HTMLHeadingElement | undefined,
  doc: Document,
  curatedChildren: NavLink[],
  used: Set<string>,
): NavLink[] {
  const result: NavLink[] = []
  const usedIds = new Set<string>()
  const inScope = (el: HTMLElement) => belongsToScope(el, h2, nextH2)

  const pushChild = (id: string, label: string, children?: NavLink[]) => {
    const clean = cleanNavLabel(label)
    if (!clean || usedIds.has(id) || result.length >= MAX_AUTO_CHILDREN) return
    usedIds.add(id)
    result.push({ id, label: clean, ...(children?.length ? { children } : {}) })
  }

  // 1. SE appendix page-notes: use top-level page chapter sections as second-level children (no inner h3 ids)
  if (h2.id === 'page-notes') {
    const chapters = Array.from(
      doc.querySelectorAll<HTMLElement>('section.se-page-chapter[id]'),
    ).filter(inScope)
    chapters.forEach((sec) => {
      const title =
        sec.querySelector<HTMLElement>('.se-page-chapter-head h3')?.textContent ?? sec.id
      pushChild(sec.id, cleanNavLabel(title))
    })
    for (const child of curatedChildren) {
      if (elementInScope(child.id, h2, nextH2, doc))
        pushChild(child.id, child.label, child.children)
    }
    return result
  }

  // 2. Candidate sub-section h3s: outside cards/quizzes/interactive headers
  const h3Nodes = Array.from(doc.querySelectorAll<HTMLHeadingElement>('h3')).filter(
    (h3) =>
      inScope(h3) &&
      !isSkippableHeading(h3) &&
      !h3.closest(
        'section.se-page-chapter, article.db-entry, div.db-entry, article.se-book-card, article.cg-entry, .card, .quiz-container, .course-replay-topics, .ppt-collapse-head, .card-header',
      ),
  )

  const cardNodes = Array.from(
    doc.querySelectorAll<HTMLElement>(
      'article.db-entry, div.db-entry, article.se-book-card, article.cg-entry, div.card, section.card',
    ),
  ).filter(
    (card) => inScope(card) && isExampleCardElement(card) && !card.closest('.course-replay-topics'),
  )

  type StreamItem = { el: HTMLElement; isCard: boolean }
  const stream: StreamItem[] = [
    ...h3Nodes.map((el) => ({ el: el as HTMLElement, isCard: false })),
    ...cardNodes.map((el) => ({ el, isCard: true })),
  ]
  const cmpDoc = (a: Element, b: Element) => {
    if (a === b) return 0
    return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
  }
  stream.sort((a, b) => cmpDoc(a.el, b.el))

  // Include curated non-card links in stream (e.g. custom subtopic banners)
  for (const child of curatedChildren) {
    const el = elementInScope(child.id, h2, nextH2, doc)
    if (!el || stream.some((s) => s.el === el || el.contains(s.el) || s.el.contains(el))) continue
    if (isExampleCardElement(el)) continue
    stream.push({ el, isCard: false })
  }
  stream.sort((a, b) => cmpDoc(a.el, b.el))

  let currentSub: NavLink | null = null
  const ungroupedCards: HTMLElement[] = []
  let seq = 0

  const attachCard = (card: HTMLElement) => {
    if (!card.id) card.id = uniqueId(slugifyHeading(exampleCardLabel(card), 'card'), used)
    const leaf: NavLink = { id: card.id, label: exampleCardLabel(card) }
    if (currentSub && !ungroupedCards.length) {
      currentSub.children ??= []
      if (!currentSub.children.some((c) => c.id === leaf.id)) currentSub.children.push(leaf)
    } else if (currentSub) {
      // Once a dedicated card group has started, keep loose cards together? No: attach to currentSub normally
      currentSub.children ??= []
      if (!currentSub.children.some((c) => c.id === leaf.id)) currentSub.children.push(leaf)
    } else {
      ungroupedCards.push(card)
    }
  }

  for (const item of stream) {
    if (item.isCard) {
      attachCard(item.el)
      continue
    }
    const el = item.el
    const label = cleanNavLabel(el.textContent ?? '')
    if (!label) continue
    if (!el.id) el.id = uniqueId(slugifyHeading(label, `topic-${++seq}`), used)
    if (usedIds.has(el.id)) {
      currentSub = result.find((r) => r.id === el.id) ?? currentSub
      continue
    }
    pushChild(el.id, label)
    currentSub = result[result.length - 1] ?? null
  }

  // Group cards that have no owning h3 under a second-level "例题与习题精讲" group
  if (ungroupedCards.length) {
    const anchorId = uniqueId(`${h2.id}-example-group`, used)
    // Insert anchor span INSIDE the first card so external sibling relationships (toggle -> card) stay intact
    const firstCard = ungroupedCards[0]
    const span = doc.createElement('span')
    span.id = anchorId
    span.className = 'toc-group-anchor'
    span.setAttribute('aria-hidden', 'true')
    firstCard.prepend(span)

    const groupEntry: NavLink = {
      id: anchorId,
      label: ungroupedCards.every((c) => c.classList.contains('cg-entry'))
        ? '本章考点与条目'
        : '例题与习题精讲',
      children: ungroupedCards.map((card) => ({
        id: card.id,
        label: exampleCardLabel(card),
      })),
    }
    // Place group by document order relative to second-level entries
    let insertAt = result.length
    for (let i = 0; i < result.length; i++) {
      const el = doc.getElementById(result[i].id)
      if (el && cmpDoc(el, firstCard) > 0) {
        insertAt = i
        break
      }
    }
    result.splice(insertAt, 0, groupEntry)
  }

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
