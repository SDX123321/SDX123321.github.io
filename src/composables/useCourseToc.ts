import { computed, nextTick, ref, type Ref } from 'vue'
import type { CourseContent } from '../data/course-content'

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

  let chapterHeadings: HTMLElement[] = []
  let trackedElements: HTMLElement[] = []
  let subIdsList: { id: string }[] = []
  let progressFrame = 0

  function initExpanded() {
    const map: Record<string, boolean> = {}
    course.value?.nav.forEach((link) => {
      if (link.children?.length) map[link.id] = true
    })
    expandedNav.value = map
    navQuery.value = ''
    activeSection.value = ''
    activeHeading.value = ''
  }

  const activeLabel = computed(() => {
    const nav = course.value?.nav ?? []
    const link = nav.find((item) => item.id === activeSection.value)
    const child = link?.children?.find((c) => c.id === activeHeading.value)
    const clean = (s: string) => s.replace(/<[^>]+>/g, '').trim()
    return child ? clean(child.label) : link ? clean(link.label) : ''
  })

  function refreshNavTargets() {
    const root = contentElement.value
    if (!root || !course.value) return
    const topIds = new Set(course.value.nav.map((link) => link.id))
    subIdsList = []
    course.value.nav.forEach((link) =>
      (link.children ?? []).forEach((c) => {
        if (!subIdsList.some((item) => item.id === c.id)) subIdsList.push({ id: c.id })
      }),
    )
    const subIds = new Set(subIdsList.map((c) => c.id))
    chapterHeadings = [...root.querySelectorAll<HTMLElement>('[id]')].filter((el) =>
      topIds.has(el.id),
    )
    trackedElements = [...root.querySelectorAll<HTMLElement>('[id]')].filter(
      (el) => (topIds.has(el.id) || subIds.has(el.id)) && el.tagName !== 'A',
    )
  }

  function parentNavForHeading(id: string): string {
    for (const link of course.value?.nav ?? []) {
      if (link.id === id) return id
      if ((link.children ?? []).some((c) => c.id === id)) return link.id
    }
    return ''
  }

  function highlightCurrentReadingBlock(id: string) {
    const root = contentElement.value
    if (!root) return
    root
      .querySelectorAll('.is-current-reading')
      .forEach((el) => el.classList.remove('is-current-reading'))
    if (!id) return
    const el = document.getElementById(id)
    if (el && root.contains(el)) el.classList.add('is-current-reading')
  }

  function keepActiveNavVisible() {
    void nextTick(() => {
      const sidebar = document.getElementById('course-sidebar')
      const active = sidebar?.querySelector<HTMLElement>('.nav-sublink.active, .nav-link.active')
      if (!sidebar || !active) return
      const list = sidebar.querySelector<HTMLElement>('.toc-nav-list') ?? sidebar
      const listRect = list.getBoundingClientRect()
      const actRect = active.getBoundingClientRect()
      if (actRect.top < listRect.top + 8 || actRect.bottom > listRect.bottom - 8) {
        list.scrollTop += actRect.top - listRect.top - listRect.height / 3
      }
    })
  }

  function updateActiveSection() {
    if (!contentElement.value) return
    const line = window.scrollY + (window.innerWidth <= 768 ? 96 : 108)
    const topIds = new Set(chapterHeadings.map((el) => el.id))
    const subIds = new Set(subIdsList.map((item) => item.id))

    const stream = trackedElements
      .filter((el) => el.getClientRects().length)
      .map((el) => ({
        id: el.id,
        isTop: topIds.has(el.id),
        isSub: subIds.has(el.id),
        docTop: el.getBoundingClientRect().top + window.scrollY,
      }))
      .sort((a, b) => a.docTop - b.docTop)

    let activeTopId = ''
    let activeChildId = ''
    for (const item of stream) {
      if (item.docTop > line) break
      if (item.isTop) {
        activeTopId = item.id
        activeChildId = item.id
      } else if (item.isSub) {
        const parent = parentNavForHeading(item.id)
        if (!activeTopId || parent === activeTopId) activeChildId = item.id
      }
    }

    const bottomReached =
      window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 60
    if (bottomReached && course.value?.nav.length) {
      const lastNav = course.value.nav[course.value.nav.length - 1]
      activeTopId = lastNav.id
      activeChildId = lastNav.children?.length
        ? lastNav.children[lastNav.children.length - 1].id
        : lastNav.id
    }

    activeSection.value = activeTopId
    activeHeading.value = activeChildId
    highlightCurrentReadingBlock(activeChildId)
    keepActiveNavVisible()
  }

  function updateProgress() {
    if (progressFrame) return
    progressFrame = requestAnimationFrame(() => {
      progressFrame = 0
      const max = document.documentElement.scrollHeight - window.innerHeight
      const progress = max > 0 ? Math.max(0, Math.min(100, (window.scrollY / max) * 100)) : 0
      if (progressBar.value) progressBar.value.style.transform = `scaleX(${progress / 100})`
      if (progressText.value) progressText.value.textContent = `${Math.round(progress)}%`
      showBackTop.value = progress > 12
    })
  }

  function scrollTargetIntoView(target: HTMLElement) {
    const offset = window.innerWidth <= 768 ? 74 : 76
    const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - offset)
    const htmlEl = document.documentElement
    const prevBehavior = htmlEl.style.scrollBehavior
    htmlEl.style.scrollBehavior = 'auto'
    window.scrollTo(0, top)
    htmlEl.style.scrollBehavior = prevBehavior
    if (target.id) history.replaceState(history.state, '', '#' + encodeURIComponent(target.id))
    target.classList.remove('anchor-flash')
    void target.offsetWidth
    target.classList.add('anchor-flash')
    window.setTimeout(() => target.classList.remove('anchor-flash'), 1300)
    activeHeading.value = target.id
    activeSection.value = parentNavForHeading(target.id) || target.id
    highlightCurrentReadingBlock(target.id)
    keepActiveNavVisible()
  }

  function scrollToAnchor(id: string) {
    const target = document.getElementById(id)
    if (target && contentElement.value?.contains(target)) {
      scrollTargetIntoView(target)
      return
    }
    // Target may be inside lazy appendix; dispatch event to load then retry
    window.dispatchEvent(new CustomEvent('course:need-appendix'))
    window.setTimeout(() => {
      const later = document.getElementById(id)
      if (later) scrollTargetIntoView(later)
    }, 120)
  }

  function toggleGroup(id: string) {
    expandedNav.value = { ...expandedNav.value, [id]: !expandedNav.value[id] }
  }

  function resetTracking() {
    chapterHeadings = []
    trackedElements = []
    subIdsList = []
  }

  function cancelFrames() {
    if (progressFrame) cancelAnimationFrame(progressFrame)
    progressFrame = 0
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
