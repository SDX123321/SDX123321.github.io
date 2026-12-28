import { computed, ref, type Ref } from 'vue'
import type { CourseContent } from '../data/course-content'

interface TrackedAnchor {
  id: string
  parentId: string
  el: HTMLElement
  top: number
  endTop?: number
}

export function useCourseToc(
  course: Ref<CourseContent | undefined>,
  contentElement: Ref<HTMLElement | null>,
) {
  const expandedNav = ref<Record<string, boolean>>({})
  const navQuery = ref('')
  const activeSection = ref('')
  const activeHeading = ref('')
  const progressBar = ref<HTMLElement | null>(null)
  const progressText = ref<HTMLElement | null>(null)
  const showBackTop = ref(false)

  let tracked: TrackedAnchor[] = []
  let scrollRaf = 0
  let navVisibleRaf = 0
  let lastHighlighted: HTMLElement | null = null
  let lastActiveSubId = ''
  let lastProgressPct = -1
  let lastProgressBtn: HTMLElement | null = null
  let lastTopProgressBtn: HTMLElement | null = null
  let lastProgressValue = -1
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
    lastHighlighted = null
    lastActiveSubId = ''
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
    for (const el of root.querySelectorAll<HTMLElement>('[id]')) {
      const parentId = parentById.get(el.id)
      if (!parentId || el.tagName === 'A' || seen.has(el.id)) continue
      if (el.closest('[data-appendix-loading="true"]')) continue
      seen.add(el.id)
      next.push({
        id: el.id,
        parentId,
        el,
        top: el.getBoundingClientRect().top + window.scrollY,
      })
    }
    next.sort((a, b) => a.top - b.top)
    for (let i = 0; i < next.length; i++) {
      const following = next.slice(i + 1).find((item) => item.top > next[i].top + 8)
      next[i].endTop = following ? following.top : document.documentElement.scrollHeight
    }
    tracked = next
    tocBtnCache.clear()
    lastProgressBtn = null
    lastProgressValue = -1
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
      timer = window.setTimeout(() => refreshOffsetsOnly(), 160)
    })
    resizeObserver.observe(root)
  }

  function refreshOffsetsOnly() {
    const scrollY = window.scrollY
    for (const item of tracked) {
      item.top = item.el.getBoundingClientRect().top + scrollY
    }
    tracked.sort((a, b) => a.top - b.top)
    scheduleScrollUpdate()
  }

  function highlightCurrentReadingBlock(id: string) {
    if (id === lastActiveSubId) return
    lastActiveSubId = id
    lastHighlighted?.classList.remove('is-current-reading')
    lastHighlighted = null
    if (!id) return
    const match = tracked.find((t) => t.id === id)?.el
    if (match && contentElement.value?.contains(match)) {
      match.classList.add('is-current-reading')
      lastHighlighted = match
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
      // Comfort band: keep the active entry between 22% and 55% of the visible TOC,
      // so once it moves past ~halfway down, the TOC automatically rises a stretch
      // and reveals upcoming sibling sections instead of hugging the bottom edge.
      const topComfort = listRect.top + zoneHeight * 0.22
      const bottomComfort = listRect.top + zoneHeight * 0.55

      let delta = 0
      if (actRect.top < topComfort) {
        delta = actRect.top - (listRect.top + zoneHeight * 0.3)
      } else if (actRect.bottom > bottomComfort) {
        delta = actRect.top - (listRect.top + zoneHeight * 0.3)
      }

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

  function applyScrollPosition() {
    if (!tracked.length) return
    const scrollY = window.scrollY
    const line = scrollY + (window.innerWidth <= 768 ? 96 : 108)

    // Binary search for last anchor at or above reading line: O(log n)
    let lo = 0
    let hi = tracked.length - 1
    let idx = -1
    while (lo <= hi) {
      const mid = (lo + hi) >>> 1
      if (tracked[mid].top <= line) {
        idx = mid
        lo = mid + 1
      } else {
        hi = mid - 1
      }
    }

    let activeTop = ''
    let activeSub = ''
    if (idx >= 0) {
      const current = tracked[idx]
      activeTop = current.parentId
      activeSub = current.id
    }

    const docHeight = document.documentElement.scrollHeight
    const bottomReached = window.innerHeight + scrollY >= docHeight - 80
    if (bottomReached && course.value?.nav.length) {
      const lastNav = course.value.nav[course.value.nav.length - 1]
      activeTop = lastNav.id
      activeSub = lastNav.children?.length
        ? lastNav.children[lastNav.children.length - 1].id
        : lastNav.id
    }

    if (activeTop && activeTop !== activeSection.value) activeSection.value = activeTop
    if (activeSub && activeSub !== activeHeading.value) activeHeading.value = activeSub
    if (activeSub || activeTop) {
      if (activeSub) highlightCurrentReadingBlock(activeSub)
      updateTocProgressBar(activeSub, activeTop, idx, line)
      keepActiveNavVisible()
    } else {
      clearTocProgressBar()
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

  function clearTocProgressBar() {
    clearBarOn(lastProgressBtn)
    clearBarOn(lastTopProgressBtn)
    lastProgressBtn = null
    lastTopProgressBtn = null
    lastProgressValue = -1
  }

  function applyFill(btn: HTMLElement | null, pct: number): boolean {
    if (!btn) return false
    const rounded = Math.round(Math.max(2, Math.min(100, pct)) * 2) / 2
    btn.classList.add('toc-progress-item')
    if (btn !== lastProgressBtn || Math.abs(rounded - lastProgressValue) >= 0.5) {
      btn.style.setProperty('--toc-progress', rounded.toFixed(1) + '%')
    }
    return true
  }

  function spanPct(start: number, end: number, line: number): number {
    const span = Math.max(1, end - start)
    return ((line - start) / span) * 100
  }

  function updateTocProgressBar(
    activeSubId: string,
    activeTopId: string,
    anchorIndex: number,
    line: number,
  ) {
    // 1. Current leaf item (or top link when no sub-item) progress
    const item = anchorIndex >= 0 ? tracked[anchorIndex] : undefined
    const subBtn = activeSubId ? findTocButton(activeSubId) : null
    const subEnd =
      item?.endTop && item.endTop > item.top ? item.endTop : (item?.top ?? 0) + window.innerHeight

    if (subBtn && subBtn.classList.contains('nav-sublink') && item) {
      const pct = spanPct(item.top, subEnd, line)
      if (lastProgressBtn && lastProgressBtn !== subBtn) clearBarOn(lastProgressBtn)
      applyFill(subBtn, pct)
      lastProgressBtn = subBtn
      lastProgressValue = Math.round(Math.max(2, Math.min(100, pct)) * 2) / 2
    } else {
      clearBarOn(lastProgressBtn)
      lastProgressBtn = null
      lastProgressValue = -1
    }

    // 2. Parent chapter (一级单元标题) progress across the whole chapter span
    const topBtn = activeTopId ? findTocButton(activeTopId) : null
    const chapterStartItem = activeTopId ? tracked.find((t) => t.id === activeTopId) : undefined
    if (topBtn && chapterStartItem) {
      const chapterIdx = tracked.indexOf(chapterStartItem)
      const nextChapterItem = tracked.slice(chapterIdx + 1).find((t) => t.parentId !== activeTopId)
      const chapterEnd = nextChapterItem
        ? nextChapterItem.top
        : document.documentElement.scrollHeight
      const pct = spanPct(chapterStartItem.top, chapterEnd, line)
      applyFill(topBtn, pct)
      lastTopProgressBtn = topBtn
    } else {
      if (lastTopProgressBtn && lastTopProgressBtn !== topBtn) clearBarOn(lastTopProgressBtn)
      lastTopProgressBtn = null
    }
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
    // Expand any collapsed ancestor containers so the anchor can actually be reached
    target.closest('.section.collapsed')?.classList.remove('collapsed')
    const section = target.closest('.section')
    if (section && section.classList.contains('collapsed')) section.classList.remove('collapsed')
    target.parentElement?.closest('.collapsed')?.classList.remove('collapsed')
    target
      .querySelectorAll('.is-collapsible-card:not(.open)')
      .forEach((c) => c.classList.add('open'))
    if (target.classList.contains('is-collapsible-card')) target.classList.add('open')
    const offset = window.innerWidth <= 768 ? 74 : 76
    const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - offset)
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
    highlightCurrentReadingBlock(target.id)
    scheduleScrollUpdate()
    keepActiveNavVisible()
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
      if (later) scrollTargetIntoView(later)
    }, 140)
  }

  function toggleGroup(id: string) {
    expandedNav.value = { ...expandedNav.value, [id]: !expandedNav.value[id] }
  }

  function resetTracking() {
    tracked = []
    lastHighlighted = null
    lastActiveSubId = ''
    clearTocProgressBar()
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
    toggleGroup,
    resetTracking,
    cancelFrames,
  }
}
