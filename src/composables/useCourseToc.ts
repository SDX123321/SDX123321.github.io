import { computed, ref, type Ref } from 'vue'
import type { CourseContent } from '../data/course-content'
import { expandParentPptSections } from '../lib/databasePptFolding'

interface TrackedAnchor {
  id: string
  parentId: string
  el: HTMLElement
  top: number
  bottom: number
  left: number
  right: number
  rowIndex: number
  rowTop: number
  rowBottom: number
  isParallel: boolean
}

export function useCourseToc(
  course: Ref<CourseContent | undefined>,
  contentElement: Ref<HTMLElement | null>,
) {
  const expandedNav = ref<Record<string, boolean>>({})
  const navQuery = ref('')
  const activeSection = ref('')
  const activeHeading = ref('')
  const peerHeadingIds = ref<string[]>([])
  const progressBar = ref<HTMLElement | null>(null)
  const progressText = ref<HTMLElement | null>(null)
  const showBackTop = ref(false)

  let tracked: TrackedAnchor[] = []
  let rowOrder: number[] = []
  let scrollRaf = 0
  let navVisibleRaf = 0
  let lastHighlighted: HTMLElement[] = []
  let lastActiveRowKey = ''
  let lastProgressPct = -1
  let lastProgressBtns: HTMLElement[] = []
  let lastTopProgressBtn: HTMLElement | null = null
  let pinnedId = ''
  let pinnedRowIndex = -1
  let hoverId = ''
  const tocBtnCache = new Map<string, HTMLElement>()
  let resizeObserver: ResizeObserver | undefined
  let observedRoot: HTMLElement | null = null

  function initExpanded() {
    const map: Record<string, boolean> = {}
    course.value?.nav.forEach((link) => {
      if (link.children?.length) map[link.id] = true
    })
    expandedNav.value = map
    navQuery.value = ''
    activeSection.value = ''
    activeHeading.value = ''
    peerHeadingIds.value = []
    lastHighlighted = []

    lastActiveRowKey = ''
    pinnedId = ''
    pinnedRowIndex = -1
  }

  const activeLabel = computed(() => {
    const nav = course.value?.nav ?? []
    if (activeHeading.value) {
      for (const link of nav) {
        const child = link.children?.find((c) => c.id === activeHeading.value)
        if (child) return formatPlain(child.label)
      }
    }
    const link = nav.find((item) => item.id === activeSection.value)
    return link ? formatPlain(link.label) : ''
  })

  function formatPlain(s: string) {
    return s
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  }

  /**
   * Groups tracked anchors into visual rows. Two anchors belong to the same visual
   * row iff they sit side-by-side (tops within 36px AND non-overlapping horizontal boxes),
   * so stacked headings in narrow columns never merge while two-column cards do.
   */
  function buildVisualRows(list: TrackedAnchor[]) {
    list.sort((a, b) => a.top - b.top || a.left - b.left)
    let currentRow = -1
    let groupRowTop = 0
    let rowBottom = 0
    let rowRightEdge = -1

    for (const item of list) {
      const isSideBySide =
        currentRow >= 0 && Math.abs(item.top - groupRowTop) < 36 && item.left >= rowRightEdge - 12

      if (isSideBySide) {
        item.rowIndex = currentRow
        rowBottom = Math.max(rowBottom, item.bottom)
        rowRightEdge = Math.max(rowRightEdge, item.right)
      } else {
        currentRow += 1
        groupRowTop = item.top
        item.rowIndex = currentRow
        rowBottom = item.bottom
        rowRightEdge = item.right
      }
      item.rowTop = groupRowTop
      item.rowBottom = rowBottom
    }

    // Finalize row heights and mark parallel rows (more than 1 member)
    for (let r = 0; r <= currentRow; r++) {
      const members = list.filter((it) => it.rowIndex === r)
      if (!members.length) continue
      const top = members[0].top
      const bottom = Math.max(...members.map((m) => m.bottom))
      const parallel =
        members.length > 1 && members[0].parentId === members[members.length - 1].parentId
      for (const m of members) {
        m.rowTop = top
        m.rowBottom = bottom
        m.isParallel = parallel
      }
    }

    rowOrder = []
    for (const item of list) {
      if (!rowOrder.includes(item.rowIndex)) rowOrder.push(item.rowIndex)
    }
  }

  function refreshNavTargets() {
    const root = contentElement.value
    if (!root || !course.value) return
    const parentById = new Map<string, string>()
    for (const link of course.value.nav) {
      parentById.set(link.id, link.id)
      for (const child of link.children ?? []) {
        if (!parentById.has(child.id)) parentById.set(child.id, link.id)
      }
    }

    const next: TrackedAnchor[] = []
    const seen = new Set<string>()
    const scrollY = window.scrollY
    for (const el of root.querySelectorAll<HTMLElement>('[id]')) {
      const parentId = parentById.get(el.id)
      if (!parentId || el.tagName === 'A' || seen.has(el.id)) continue
      if (el.closest('[data-appendix-loading="true"]')) continue
      const rect = el.getBoundingClientRect()
      if (rect.width === 0 && rect.height === 0) continue
      seen.add(el.id)
      next.push({
        id: el.id,
        parentId,
        el,
        top: rect.top + scrollY,
        bottom: rect.bottom + scrollY,
        left: rect.left,
        right: rect.right,
        rowIndex: -1,
        rowTop: rect.top + scrollY,
        rowBottom: rect.bottom + scrollY,
        isParallel: false,
      })
    }

    buildVisualRows(next)
    tracked = next
    tocBtnCache.clear()
    clearTocProgressBars()
    lastActiveRowKey = ''
    observeResize(root)
  }

  function observeResize(root: HTMLElement) {
    if (typeof ResizeObserver === 'undefined') return
    if (observedRoot === root) return
    resizeObserver?.disconnect()
    observedRoot = root
    let timer = 0
    resizeObserver = new ResizeObserver(() => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => refreshNavTargets(), 150)
    })
    resizeObserver.observe(root)
  }

  function applyReadingHighlight(ids: string[]) {
    const changed =
      ids.length !== lastHighlighted.length || ids.some((id, i) => lastHighlighted[i]?.id !== id)
    if (!changed) return
    lastHighlighted.forEach((el) => el.classList.remove('is-current-reading'))
    lastHighlighted = []
    const root = contentElement.value
    for (const id of ids) {
      const match = tracked.find((t) => t.id === id)?.el
      if (match && root?.contains(match)) {
        match.classList.add('is-current-reading')
        lastHighlighted.push(match)
      }
    }
  }

  function keepActiveNavVisible() {
    if (navVisibleRaf) return
    navVisibleRaf = requestAnimationFrame(() => {
      navVisibleRaf = 0
      const sidebar = document.getElementById('course-sidebar')
      if (!sidebar) return
      const active = sidebar.querySelector<HTMLElement>('.nav-sublink.active, .nav-link.active')
      if (!active) return
      const list = sidebar.querySelector<HTMLElement>('.toc-nav-list')
      if (!list) return
      const listRect = list.getBoundingClientRect()
      const actRect = active.getBoundingClientRect()
      const zoneHeight = listRect.height
      const topComfort = listRect.top + zoneHeight * 0.22
      const bottomComfort = listRect.top + zoneHeight * 0.55

      let delta = 0
      if (actRect.top < topComfort) delta = actRect.top - (listRect.top + zoneHeight * 0.3)
      else if (actRect.bottom > bottomComfort)
        delta = actRect.top - (listRect.top + zoneHeight * 0.3)

      if (Math.abs(delta) > 1) {
        list.scrollTo({
          top: Math.max(0, Math.min(list.scrollHeight - list.clientHeight, list.scrollTop + delta)),
          behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
            ? 'auto'
            : 'smooth',
        })
      }
    })
  }

  function rowMembers(rowIndex: number): TrackedAnchor[] {
    return tracked.filter((t) => t.rowIndex === rowIndex)
  }

  function applyScrollPosition() {
    if (!tracked.length || !rowOrder.length) return
    const scrollY = window.scrollY
    const line = scrollY + (window.innerWidth <= 768 ? 96 : 108)

    // Find active visual row via binary search over row top positions
    let lo = 0
    let hi = rowOrder.length - 1
    let rowPos = -1
    while (lo <= hi) {
      const mid = (lo + hi) >>> 1
      const members = rowMembers(rowOrder[mid])
      const rTop = members[0]?.rowTop ?? 0
      if (rTop <= line + 24) {
        rowPos = mid
        lo = mid + 1
      } else {
        hi = mid - 1
      }
    }

    const docHeight = document.documentElement.scrollHeight
    const bottomReached = window.innerHeight + scrollY >= docHeight - 80
    let members: TrackedAnchor[] = rowPos >= 0 ? rowMembers(rowOrder[rowPos]) : []

    // Keep current visual row active while reading through its vertical span
    if (rowPos + 1 < rowOrder.length && members.length) {
      const nextRowFirst = rowMembers(rowOrder[rowPos + 1])[0]
      if (nextRowFirst && line >= nextRowFirst.rowTop) {
        rowPos += 1
        members = rowMembers(rowOrder[rowPos])
      }
    }

    if (!members.length) {
      members = [tracked[0]]
    }

    const activeTop = members[0].parentId
    const parallel = members.length > 1

    // Choose primary card in this row: pinned click > hovered card > leftmost card
    let primary = members[0]
    if (pinnedId && pinnedRowIndex !== primary.rowIndex) {
      pinnedId = ''
      pinnedRowIndex = -1
    }
    const pinnedInRow = pinnedId ? members.find((m) => m.id === pinnedId) : undefined
    if (pinnedInRow && pinnedRowIndex === primary.rowIndex) {
      primary = pinnedInRow
    } else if (hoverId) {
      const hovered = members.find((m) => m.id === hoverId)
      if (hovered) primary = hovered
    }

    // When hovering a parallel card, show it as primary; otherwise default to leftmost
    let activeSub = activeTop
    let peers: string[] = []
    if (parallel) {
      activeSub = primary.id
      peers = members.filter((m) => m.id !== primary.id).map((m) => m.id)
    } else {
      activeSub = primary.id
      // For non-parallel rows, keep pinned card only while its own block is in view
      if (pinnedId && pinnedInRow && pinnedRowIndex === primary.rowIndex) activeSub = pinnedInRow.id
    }

    if (bottomReached && course.value?.nav.length) {
      const lastNav = course.value.nav[course.value.nav.length - 1]
      activeSection.value = lastNav.id
      activeHeading.value = lastNav.children?.length
        ? lastNav.children[lastNav.children.length - 1].id
        : lastNav.id
      peerHeadingIds.value = []
      return
    }

    activeSection.value = activeTop
    activeHeading.value = activeSub
    peerHeadingIds.value = parallel ? peers : []

    const rowKey = `${primary.rowIndex}:${activeSub}:${peers.join(',')}`
    if (rowKey !== lastActiveRowKey) {
      lastActiveRowKey = rowKey
      applyReadingHighlight([activeSub, ...(parallel ? peers : [])])
      updateTocProgressBars(activeTop, members, primary, line)
      keepActiveNavVisible()
    } else {
      // Update progress bars continuously while scrolling within the same row
      updateProgressValuesOnly(members, primary, line)
    }
  }

  function findTocButton(id: string): HTMLElement | null {
    const cached = tocBtnCache.get(id)
    if (cached && cached.isConnected) return cached
    const btn = document.querySelector<HTMLElement>(
      '#course-sidebar [data-toc-id="' + CSS.escape(id) + '"]',
    )
    if (btn) tocBtnCache.set(id, btn)
    return btn
  }

  function clearBarOn(btn: HTMLElement | null) {
    if (!btn) return
    btn.classList.remove('toc-progress-item')
    btn.style.removeProperty('--toc-progress')
  }

  function clearTocProgressBars() {
    lastProgressBtns.forEach(clearBarOn)
    lastProgressBtns = []
    clearBarOn(lastTopProgressBtn)
    lastTopProgressBtn = null
  }

  function spanPct(start: number, end: number, line: number): number {
    const span = Math.max(1, end - start)
    return Math.max(2, Math.min(100, ((line - start) / span) * 100))
  }

  function updateTocProgressBars(
    activeTopId: string,
    members: TrackedAnchor[],
    primary: TrackedAnchor,
    line: number,
  ) {
    lastProgressBtns.forEach(clearBarOn)
    lastProgressBtns = []

    const rowBottom = members[0].rowBottom
    const isParallelRow = members.length > 1

    // Show progress on all parallel cards of the row (peers get lighter CSS fill via .active-peer)
    const targets = isParallelRow ? members : [primary]
    for (const m of targets) {
      const btn = findTocButton(m.id)
      if (!btn) continue
      const end = isParallelRow ? rowBottom : Math.max(m.bottom, rowBottom)
      btn.classList.add('toc-progress-item')
      btn.style.setProperty('--toc-progress', spanPct(m.top, end, line).toFixed(1) + '%')
      lastProgressBtns.push(btn)
    }

    updateChapterProgress(activeTopId, line)
  }

  function updateProgressValuesOnly(
    members: TrackedAnchor[],
    primary: TrackedAnchor,
    line: number,
  ) {
    const isParallelRow = members.length > 1
    const targets = isParallelRow ? members : [primary]
    for (const m of targets) {
      const btn = findTocButton(m.id)
      if (!btn || !btn.classList.contains('toc-progress-item')) continue
      const end = isParallelRow ? m.rowBottom : Math.max(m.bottom, m.rowBottom)
      btn.style.setProperty('--toc-progress', spanPct(m.top, end, line).toFixed(1) + '%')
    }
    updateChapterProgress(members[0].parentId, line)
  }

  function updateChapterProgress(activeTopId: string, line: number) {
    const topBtn = activeTopId ? findTocButton(activeTopId) : null
    if (!topBtn) return
    const chapterItems = tracked.filter((t) => t.parentId === activeTopId)
    if (!chapterItems.length) return
    const start = chapterItems[0].top
    // Next chapter top (any item whose parentId differs and comes after)
    const after = tracked.find((t) => t.parentId !== activeTopId && t.top > start + 16)
    const end = after ? after.top : document.documentElement.scrollHeight
    topBtn.classList.add('toc-progress-item')
    topBtn.style.setProperty('--toc-progress', spanPct(start, end, line).toFixed(1) + '%')
    lastTopProgressBtn = topBtn
  }

  function updateActiveSection() {
    scheduleScrollUpdate()
  }

  function scheduleScrollUpdate() {
    if (scrollRaf) return
    scrollRaf = requestAnimationFrame(() => {
      scrollRaf = 0
      applyScrollPosition()
      updateProgress()
    })
  }

  function updateProgress() {
    const max = document.documentElement.scrollHeight - window.innerHeight
    const progress = max > 0 ? Math.max(0, Math.min(100, (window.scrollY / max) * 100)) : 0
    if (progressBar.value)
      progressBar.value.style.transform = `scaleX(${(progress / 100).toFixed(4)})`
    const pct = Math.round(progress)
    if (pct !== lastProgressPct) {
      lastProgressPct = pct
      if (progressText.value) progressText.value.textContent = `${pct}%`
    }
    const backTop = progress > 12
    if (backTop !== showBackTop.value) showBackTop.value = backTop
  }

  function scrollTargetIntoView(target: HTMLElement) {
    expandParentPptSections(target)
    const detailsAncestors: HTMLDetailsElement[] = []
    let p = target.parentElement
    while (p) {
      if (p.tagName === 'DETAILS') detailsAncestors.push(p as HTMLDetailsElement)
      p = p.parentElement
    }
    detailsAncestors.forEach((d) => {
      d.open = true
    })
    target.parentElement?.closest('.collapsed')?.classList.remove('collapsed')
    target
      .querySelectorAll('.is-collapsible-card:not(.open)')
      .forEach((c) => c.classList.add('open'))
    if (target.classList.contains('is-collapsible-card')) target.classList.add('open')

    // For cards inside a parallel wrapper, align to the row top so neither side is clipped
    const rowContainer = target.closest<HTMLElement>('.double-pair-row')
    const anchorEl = rowContainer ?? target
    const offset = window.innerWidth <= 768 ? 74 : 78
    const top = Math.max(0, anchorEl.getBoundingClientRect().top + window.scrollY - offset)
    const htmlEl = document.documentElement
    const prevBehavior = htmlEl.style.scrollBehavior
    htmlEl.style.scrollBehavior = 'auto'
    window.scrollTo(0, top)
    htmlEl.style.scrollBehavior = prevBehavior

    if (target.id) {
      try {
        history.replaceState(history.state, '', '#' + encodeURIComponent(target.id))
      } catch {
        /* ignore sandboxed history errors */
      }
    }
    target.classList.remove('anchor-flash')
    void target.offsetWidth
    target.classList.add('anchor-flash')
    window.setTimeout(() => target.classList.remove('anchor-flash'), 1300)

    const parentEntry = course.value?.nav.find(
      (link) => link.id === target.id || link.children?.some((c) => c.id === target.id),
    )
    const parentId = parentEntry?.id ?? target.id
    activeSection.value = parentId
    activeHeading.value = target.id
    if (parentId && parentEntry?.children?.length) {
      expandedNav.value = { ...expandedNav.value, [parentId]: true }
    }

    // Pin this target so scroll-spy doesn't immediately snap to its parallel sibling
    refreshNavTargets()
    const found = tracked.find((t) => t.id === target.id)
    pinnedId = target.id
    pinnedRowIndex = found ? found.rowIndex : -1
    lastActiveRowKey = ''
    scheduleScrollUpdate()
    keepActiveNavVisible()
  }

  function setHoverCard(id: string) {
    if (hoverId === id) return
    hoverId = id
    lastActiveRowKey = ''
    scheduleScrollUpdate()
  }

  function pinCard(id: string) {
    const item = tracked.find((t) => t.id === id)
    if (!item) return
    pinnedId = id
    pinnedRowIndex = item.rowIndex
    lastActiveRowKey = ''
    scheduleScrollUpdate()
  }

  function scrollToAnchor(id: string) {
    const root = contentElement.value
    const target =
      root?.querySelector<HTMLElement>('#' + CSS.escape(id)) ?? document.getElementById(id)
    if (target && root?.contains(target)) {
      scrollTargetIntoView(target)
      window.dispatchEvent(new CustomEvent('course:anchor-scrolled', { detail: id }))
      return
    }
    window.dispatchEvent(new CustomEvent('course:need-appendix'))
    window.setTimeout(() => {
      const later = document.getElementById(id)
      if (later) {
        scrollTargetIntoView(later)
        refreshNavTargets()
      }
    }, 160)
  }

  function toggleGroup(id: string) {
    expandedNav.value = { ...expandedNav.value, [id]: !expandedNav.value[id] }
  }

  function resetTracking() {
    tracked = []
    rowOrder = []
    lastHighlighted.forEach((el) => el.classList.remove('is-current-reading'))
    lastHighlighted = []

    lastActiveRowKey = ''
    pinnedId = ''
    pinnedRowIndex = -1
    clearTocProgressBars()
    tocBtnCache.clear()
    resizeObserver?.disconnect()
    resizeObserver = undefined
    observedRoot = null
  }

  function cancelFrames() {
    if (scrollRaf) cancelAnimationFrame(scrollRaf)
    if (navVisibleRaf) cancelAnimationFrame(navVisibleRaf)
    scrollRaf = 0
    navVisibleRaf = 0
  }

  return {
    expandedNav,
    navQuery,
    activeSection,
    activeHeading,
    peerHeadingIds,
    activeLabel,
    progressBar,
    progressText,
    showBackTop,
    initExpanded,
    refreshNavTargets,
    updateActiveSection,
    updateProgress,
    scrollToAnchor,
    scrollTargetIntoView,
    setHoverCard,
    pinCard,
    toggleGroup,
    resetTracking,
    cancelFrames,
  }
}
