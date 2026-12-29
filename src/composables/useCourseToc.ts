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
  isLeaf: boolean
  parentCardId: string
  anchorMarker?: boolean
}

export function useCourseToc(
  course: Ref<CourseContent | undefined>,
  contentElement: Ref<HTMLElement | null>,
) {
  const expandedNav = ref<Record<string, boolean>>({})
  const navQuery = ref('')
  const activeSection = ref('')
  const activeHeading = ref('')
  const activeLeafId = ref('')
  const expandedLeaves = ref<Record<string, boolean>>({})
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
    const leafMap: Record<string, boolean> = {}
    course.value?.nav.forEach((link) => {
      if (link.children?.length) map[link.id] = true
      for (const child of link.children ?? []) {
        if (child.children?.length) leafMap[child.id] = true
      }
    })
    expandedNav.value = map
    expandedLeaves.value = leafMap
    navQuery.value = ''
    activeSection.value = ''
    activeHeading.value = ''
    activeLeafId.value = ''
    peerHeadingIds.value = []
    lastHighlighted = []

    lastActiveRowKey = ''
    pinnedId = ''
    pinnedRowIndex = -1
  }

  const activeLabel = computed(() => {
    const nav = course.value?.nav ?? []
    if (activeLeafId.value) {
      for (const link of nav) {
        for (const child of link.children ?? []) {
          const leaf = child.children?.find((l) => l.id === activeLeafId.value)
          if (leaf) return formatPlain(leaf.label)
        }
      }
    }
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

    for (const r of new Set(list.map((it) => it.rowIndex))) {
      const members = list.filter((it) => it.rowIndex === r)
      if (!members.length) continue
      const top = Math.min(...members.map((m) => m.top))
      const bottom = Math.max(...members.map((m) => m.bottom))
      const parallel =
        members.length > 1 && members.every((m) => m.parentId === members[0].parentId)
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
    const cardOfLeaf = new Map<string, string>()
    const leafIdSet = new Set<string>()
    for (const link of course.value.nav) {
      parentById.set(link.id, link.id)
      for (const child of link.children ?? []) {
        if (!parentById.has(child.id)) parentById.set(child.id, link.id)
        for (const leaf of child.children ?? []) {
          leafIdSet.add(leaf.id)
          cardOfLeaf.set(leaf.id, child.id)
          parentById.set(leaf.id, link.id)
        }
      }
    }

    const next: TrackedAnchor[] = []
    const seen = new Set<string>()
    const scrollY = window.scrollY
    for (const el of root.querySelectorAll<HTMLElement>('[id]')) {
      const parentId = parentById.get(el.id)
      if (!parentId || el.tagName === 'A' || seen.has(el.id)) continue
      if (el.closest('[data-appendix-loading="true"]') || el.classList.contains('toc-group-anchor'))
        continue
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
        isLeaf: leafIdSet.has(el.id),
        parentCardId: cardOfLeaf.get(el.id) ?? (parentById.get(el.id) !== el.id ? el.id : ''),
      })
    }

    buildVisualRows(next)
    if (pinnedId) {
      const still = next.find((t) => t.id === pinnedId)
      pinnedRowIndex = still ? still.rowIndex : -1
      if (!still) pinnedId = ''
    }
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
      const active = sidebar.querySelector<HTMLElement>(
        '.nav-leaf.active, .nav-sublink.active, .nav-link.active',
      )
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

    const rowItems = members.length ? members : [tracked[0]]
    if (pinnedId) {
      const pinItem = tracked.find((t) => t.id === pinnedId)
      if (pinItem && (line < pinItem.top - 80 || line > pinItem.bottom + 120)) {
        pinnedId = ''
        pinnedRowIndex = -1
      }
    }
    let primary = rowItems[0]
    if (
      pinnedId &&
      pinnedRowIndex !== rowItems[0]?.rowIndex &&
      pinnedRowIndex !== primary.rowIndex
    ) {
      pinnedId = ''
      pinnedRowIndex = -1
    }
    const pinnedInRow = pinnedId ? rowItems.find((m) => m.id === pinnedId) : undefined
    if (pinnedInRow && pinnedRowIndex === primary.rowIndex) {
      primary = pinnedInRow
    } else if (hoverId) {
      const hovered = rowItems.find((m) => m.id === hoverId)
      if (hovered) primary = hovered
    } else if (rowItems.length > 1) {
      let bestDist = Infinity
      for (const cand of rowItems) {
        const dist =
          line >= cand.top && line <= cand.bottom
            ? 0
            : Math.min(Math.abs(line - cand.top), Math.abs(line - cand.bottom))
        if (dist < bestDist) {
          bestDist = dist
          primary = cand
        }
      }
    }

    const activeTop = primary.parentId
    const parallel = rowItems.length > 1
    const peers: string[] = parallel
      ? rowItems.filter((m) => m.id !== primary.id).map((m) => m.id)
      : []

    const isPrimaryLeaf = primary.isLeaf
    const activeSub = isPrimaryLeaf ? primary.parentCardId || activeTop : primary.id
    const leafSub = isPrimaryLeaf ? primary.id : ''

    if (bottomReached && course.value?.nav.length) {
      const lastNav = course.value.nav[course.value.nav.length - 1]
      const lastChild = lastNav.children?.length
        ? lastNav.children[lastNav.children.length - 1]
        : undefined
      const lastLeaf = lastChild?.children?.length
        ? lastChild.children[lastChild.children.length - 1].id
        : ''
      activeSection.value = lastNav.id
      activeHeading.value = lastChild ? lastChild.id : lastNav.id
      activeLeafId.value = lastLeaf
      peerHeadingIds.value = []
      return
    }

    activeSection.value = activeTop
    activeHeading.value = activeSub
    activeLeafId.value = leafSub
    peerHeadingIds.value = parallel ? peers : []

    if (activeTop && !expandedNav.value[activeTop]) {
      expandedNav.value = { ...expandedNav.value, [activeTop]: true }
    }
    if (activeSub && isPrimaryLeaf && !expandedLeaves.value[activeSub]) {
      expandedLeaves.value = { ...expandedLeaves.value, [activeSub]: true }
    }

    const rowKey = `${primary.rowIndex}:${activeSub}:${leafSub}:${peers.join(',')}`
    if (rowKey !== lastActiveRowKey) {
      lastActiveRowKey = rowKey
      applyReadingHighlight([primary.id, ...peers])
      updateTocProgressBars(activeTop, rowItems, primary, line, isPrimaryLeaf, activeSub)
      keepActiveNavVisible()
    } else {
      updateProgressValuesOnly(rowItems, primary, line, isPrimaryLeaf)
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
    isPrimaryLeaf = false,
    groupId = '',
  ) {
    lastProgressBtns.forEach(clearBarOn)
    lastProgressBtns = []

    const isParallelRow = members.length > 1
    const targets = isParallelRow ? members : [primary]
    for (const m of targets) {
      const btn = findTocButton(m.id)
      if (!btn) continue
      btn.classList.add('toc-progress-item')
      btn.style.setProperty('--toc-progress', spanPct(m.top, m.rowBottom, line).toFixed(1) + '%')
      lastProgressBtns.push(btn)
    }

    if (isPrimaryLeaf && groupId) {
      const groupBtn = findTocButton(groupId)
      if (groupBtn) {
        const leafInGroup = tracked.filter((t) => t.parentCardId === groupId)
        if (leafInGroup.length) {
          const start = Math.min(...leafInGroup.map((l) => l.top))
          const end = Math.max(...leafInGroup.map((l) => l.bottom))
          groupBtn.classList.add('toc-progress-item')
          groupBtn.style.setProperty('--toc-progress', spanPct(start, end, line).toFixed(1) + '%')
          lastProgressBtns.push(groupBtn)
        }
      }
    }

    updateChapterProgress(activeTopId, line)
  }

  function updateProgressValuesOnly(
    members: TrackedAnchor[],
    primary: TrackedAnchor,
    line: number,
    isPrimaryLeaf = false,
  ) {
    const isParallelRow = members.length > 1
    const targets = isParallelRow ? members : [primary]
    for (const m of targets) {
      const btn = findTocButton(m.id)
      if (!btn || !btn.classList.contains('toc-progress-item')) continue
      btn.style.setProperty('--toc-progress', spanPct(m.top, m.rowBottom, line).toFixed(1) + '%')
    }
    if (isPrimaryLeaf && primary.parentCardId) {
      const groupBtn = findTocButton(primary.parentCardId)
      if (groupBtn && groupBtn.classList.contains('toc-progress-item')) {
        const leafInGroup = tracked.filter((t) => t.parentCardId === primary.parentCardId)
        if (leafInGroup.length) {
          const start = Math.min(...leafInGroup.map((l) => l.top))
          const end = Math.max(...leafInGroup.map((l) => l.bottom))
          groupBtn.style.setProperty('--toc-progress', spanPct(start, end, line).toFixed(1) + '%')
        }
      }
    }
    updateChapterProgress(primary.parentId, line)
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
    if (target.classList.contains('toc-group-anchor')) {
      const card = target.closest<HTMLElement>('article.db-entry, .se-book-card, .cg-entry')
      if (card) target = card
    }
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
    const isGroupAnchor = target.classList.contains('toc-group-anchor')
    const isLeafAnchor = !isGroupAnchor
    const anchorEl = rowContainer && !isLeafAnchor ? rowContainer : target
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

    let ownerParentId = ''
    let ownerChildId = ''
    let isLeafTarget = false
    for (const link of course.value?.nav ?? []) {
      if (link.id === target.id) ownerParentId = link.id
      for (const child of link.children ?? []) {
        if (child.id === target.id) {
          ownerParentId = link.id
          ownerChildId = child.id
        }
        if (child.children?.some((l) => l.id === target.id)) {
          ownerParentId = link.id
          ownerChildId = child.id
          isLeafTarget = true
        }
      }
    }
    const parentId = ownerParentId || target.id
    activeSection.value = parentId
    activeHeading.value = ownerChildId || target.id
    activeLeafId.value = isLeafTarget ? target.id : ''
    if (
      parentId &&
      (ownerParentId || course.value?.nav.some((l) => l.id === parentId && l.children?.length))
    ) {
      expandedNav.value = { ...expandedNav.value, [parentId]: true }
    }
    if (isLeafTarget && ownerChildId) {
      expandedLeaves.value = { ...expandedLeaves.value, [ownerChildId]: true }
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

  function clearHoverCard() {
    if (!hoverId) return
    hoverId = ''
    lastActiveRowKey = ''
    scheduleScrollUpdate()
  }

  function setHoverCard(id: string) {
    if (id === '') {
      clearHoverCard()
      return
    }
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
    if (id in expandedNav.value) {
      expandedNav.value = { ...expandedNav.value, [id]: !expandedNav.value[id] }
    }
    if (id in expandedLeaves.value) {
      expandedLeaves.value = { ...expandedLeaves.value, [id]: !expandedLeaves.value[id] }
    }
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
    activeLeafId,
    expandedLeaves,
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
    clearHoverCard,
    pinCard,
    toggleGroup,
    resetTracking,
    cancelFrames,
  }
}
