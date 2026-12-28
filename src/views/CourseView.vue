<script setup lang="ts">
import {
  computed,
  defineAsyncComponent,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  ArrowLeft,
  ArrowUp,
  BookOpen,
  BookX,
  Check,
  ChevronDown,
  ChevronRight,
  ListTree,
  Menu,
  Search,
  Trash2,
  X,
} from 'lucide-vue-next'
import CourseIcon from '../components/CourseIcon.vue'
import CommunityPanel from '../features/annotation/CommunityPanel.vue'
import CommentSection from '../features/comments/CommentSection.vue'
import { useAuth } from '../composables/useAuth'
import { isAttachmentUrl, openProtectedAttachment } from '../lib/attachmentAccess'
import { renderLatex } from '../lib/renderLatex'
import { buildBankerTable, handleOsAction, mountDspVisuals } from '../lib/courseSimulators'
import { enhanceCourseDom } from '../lib/enhanceCourseHtml'
import { mountClosureLab } from '../lib/closureLab'
import type { CourseContent } from '../data/course-content'
import '../styles/classroom-concept-visuals.css'

const AlgorithmTrainer = defineAsyncComponent(
  () => import('../features/algorithm/AlgorithmTrainer.vue'),
)
const props = defineProps<{ course?: CourseContent; loadFailed?: boolean }>()
const route = useRoute()
const router = useRouter()
const auth = useAuth()
const contentElement = ref<HTMLElement | null>(null)
const isDesktop = ref(typeof window !== 'undefined' ? window.innerWidth >= 1180 : false)
const sidebarOpen = ref(typeof window !== 'undefined' ? window.innerWidth >= 1024 : true)
const layoutMode = ref<'single' | 'double'>(
  typeof window !== 'undefined' && window.innerWidth >= 1700 ? 'double' : 'single',
)
const searchOpen = ref(false)
const searchQuery = ref('')
const navQuery = ref('')
const progressBar = ref<HTMLElement | null>(null)
const progressText = ref<HTMLElement | null>(null)
const showBackTop = ref(false)
const activeSection = ref('')
const activeHeading = ref('')
const expandedNav = ref<Record<string, boolean>>({})
const appendixReady = ref(false)

interface WrongAnswer {
  page: string
  question: string
  userAnswer: string
  correctAnswer: string
  time: number
}
const wrongAnswers = ref<WrongAnswer[]>(loadWrongAnswers())
const wrongBookOpen = ref(false)
const course = computed(() => props.course)

let chapterHeadings: HTMLElement[] = []
let allHeadings: HTMLElement[] = []
let navSubElements: { id: string; label: string }[] = []
let observer: IntersectionObserver | undefined
let progressFrame = 0
let appendixTimer: ReturnType<typeof setTimeout> | undefined
let cleanupCourseSpecific: (() => void) | undefined
let styleEl: HTMLStyleElement | undefined
let revealedElements: HTMLElement[] = []
let appendixMountPromise: Promise<void> | null = null
let boundContentElement: HTMLElement | null = null
let revealObserver: IntersectionObserver | undefined

const filteredNav = computed(() => {
  const q = navQuery.value.trim().toLowerCase()
  if (!q) return course.value?.nav ?? []
  return (course.value?.nav ?? []).filter((link) => {
    const children = (link.children ?? []).map((c) => c.label).join(' ')
    const hay = `${link.label} ${link.keywords ?? ''} ${children}`.toLowerCase()
    return hay.includes(q)
  })
})

const activeLabel = computed(() => {
  const link = course.value?.nav.find((item) => item.id === activeSection.value)
  const child = link?.children?.find((c) => c.id === activeHeading.value)
  return child ? cleanLabel(child.label) : link ? cleanLabel(link.label) : ''
})

let lastProgrammaticScrollAt = 0
let activeScrollAnimation = 0

const cleanLabel = (label: string) =>
  label
    .replace(/<span\b[^>]*\bclass=["'][^"']*\bicon\b[^"']*["'][^>]*>.*?<\/span>/gis, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([\da-f]+);/gi, (_, code: string) =>
      String.fromCodePoint(Number.parseInt(code, 16)),
    )
    .replace(/\s+/g, ' ')
    .trim()

watch(
  course,
  (next, _, onCleanup) => {
    if (!next) return
    styleEl?.remove()
    styleEl = undefined
    if (next.stylesheet) {
      styleEl = document.createElement('style')
      styleEl.dataset.courseStyle = next.id
      styleEl.textContent = next.stylesheet
      document.head.prepend(styleEl)
    }
    appendixReady.value = false
    appendixMountPromise = null
    activeSection.value = ''
    activeHeading.value = ''
    sidebarOpen.value = window.innerWidth >= 1024
    const initExp: Record<string, boolean> = {}
    next.nav.forEach((l) => {
      if (l.children?.length) initExp[l.id] = true
    })
    expandedNav.value = initExp
    navQuery.value = ''
    localStorage.setItem('review_recent_course', next.id)
    onCleanup(() => {
      styleEl?.remove()
      styleEl = undefined
      cleanupEnhancements()
    })
  },
  { immediate: true },
)

watch(
  contentElement,
  (el) => {
    cleanupEnhancements()
    if (!el || !course.value) return
    enhanceCourseDom(el)
    bindContentEvents(el)
    restoreQuizSelections()
    refreshNavTargets()
    prepareReveals()
    el.querySelectorAll<HTMLElement>('[data-closure-lab]').forEach((slot) => {
      if (slot.dataset.labMounted) return
      slot.dataset.labMounted = 'true'
      mountClosureLab(slot)
    })
    if (course.value.id === 'dsp') {
      mountDspVisuals(el)
    } else if (course.value.id === 'os' && el.querySelector('#bankerTables')) {
      buildBankerTable(el)
    }
    void renderMathFor(el).then(() => {
      if (contentElement.value !== el) return
      scheduleAppendixMount()
      void scrollToRouteHash()
      updateActiveSection()
      applyDoubleColumnPairs(el, layoutMode.value === 'double')
      updateProgress()
    })
  },
  { flush: 'post' },
)

watch(layoutMode, (mode) => {
  void nextTick(() => {
    applyDoubleColumnPairs(contentElement.value, mode === 'double')
  })
})

watch(
  () => route.hash,
  () => {
    if (course.value && route.hash) void scrollToRouteHash()
  },
)

function applyDoubleColumnPairs(root: HTMLElement | null, enabled: boolean) {
  if (!root) return
  // Unwrap all previous pair rows first (preserving document order)
  root.querySelectorAll('.double-pair-row').forEach((row) => {
    const parent = row.parentNode
    if (!parent) return
    while (row.firstChild) parent.insertBefore(row.firstChild, row)
    parent.removeChild(row)
  })
  if (!enabled || window.innerWidth < 1440) return
  const cardSelector = '.db-entry, .cg-entry, .quiz-container, .se-book-card, .se-template'
  let group: Element[] = []
  const flush = () => {
    if (group.length < 2) {
      group = []
      return
    }
    // group contiguous runs in pairs of 2, odd trailing card stays single in a pair row for alignment
    for (let i = 0; i < group.length; i += 2) {
      const chunk = group.slice(i, i + 2)
      const wrapper = document.createElement('div')
      wrapper.className = 'double-pair-row'
      chunk[0].parentNode?.insertBefore(wrapper, chunk[0])
      chunk.forEach((node) => wrapper.appendChild(node))
    }
    group = []
  }
  const children = [...root.children]
  for (const el of children) {
    if (el.matches(cardSelector)) group.push(el)
    else flush()
  }
  flush()
}

function cleanupEnhancements() {
  if (appendixTimer) clearTimeout(appendixTimer)
  appendixTimer = undefined
  revealObserver?.disconnect()
  revealObserver = undefined
  if (activeScrollAnimation) cancelAnimationFrame(activeScrollAnimation)
  activeScrollAnimation = 0
  cleanupCourseSpecific?.()
  cleanupCourseSpecific = undefined
  observer?.disconnect()
  observer = undefined
  chapterHeadings = []
  allHeadings = []
  unbindContentEvents()
  revealedElements.forEach((el) => el.classList.remove('reveal-target', 'is-revealed'))
  revealedElements = []
}

function refreshNavTargets() {
  const root = contentElement.value
  if (!root || !course.value) return
  const topIds = new Set(course.value.nav.map((link) => link.id))
  navSubElements = []
  course.value.nav.forEach((link) =>
    (link.children ?? []).forEach((c) => {
      if (!navSubElements.some((item) => item.id === c.id))
        navSubElements.push({ id: c.id, label: c.label })
    }),
  )
  const subIds = new Set(navSubElements.map((c) => c.id))
  chapterHeadings = [...root.querySelectorAll<HTMLElement>('[id]')].filter((el) =>
    topIds.has(el.id),
  )
  allHeadings = [...root.querySelectorAll<HTMLElement>('[id]')].filter(
    (el) => (topIds.has(el.id) || subIds.has(el.id)) && el.tagName !== 'A',
  )
  observeHeadings()
}

function observeHeadings() {
  observer?.disconnect()
  observer = undefined
}

function bindContentEvents(el: HTMLElement) {
  if (boundContentElement === el) return
  unbindContentEvents()
  el.addEventListener('click', handleSimulatorClickDelegate, true)
  el.addEventListener('click', handleContentClick)
  el.addEventListener('click', handleQuizActionCapture, true)
  el.addEventListener('change', handleContentChange)
  boundContentElement = el
}

function unbindContentEvents() {
  if (!boundContentElement) return
  boundContentElement.removeEventListener('click', handleSimulatorClickDelegate, true)
  boundContentElement.removeEventListener('click', handleContentClick)
  boundContentElement.removeEventListener('click', handleQuizActionCapture, true)
  boundContentElement.removeEventListener('change', handleContentChange)
  boundContentElement = null
}

function parentNavForHeading(id: string): string {
  for (const link of course.value?.nav ?? []) {
    if (link.id === id) return id
    if ((link.children ?? []).some((c) => c.id === id)) return link.id
  }
  return ''
}

function updateActiveSection() {
  if (!contentElement.value) return
  const line = window.scrollY + (window.innerWidth <= 768 ? 96 : 108)
  const topIds = new Set(chapterHeadings.map((el) => el.id))
  const subIds = new Set(navSubElements.map((item) => item.id))

  // Build a single ordered stream of (id, isTop) sorted by document position
  const stream = allHeadings
    .filter((el) => el.getClientRects().length)
    .map((el) => ({
      id: el.id,
      isTop: topIds.has(el.id),
      isSub: subIds.has(el.id),
      docTop: el.getBoundingClientRect().top + window.scrollY,
    }))
    .sort((x, y) => x.docTop - y.docTop)

  let activeTopId = ''
  let activeChildId = ''
  for (const item of stream) {
    if (item.docTop > line) break
    if (item.isTop) {
      activeTopId = item.id
      activeChildId = item.id
    } else if (item.isSub) {
      const parent = parentNavForHeading(item.id)
      if (!activeTopId || parent === activeTopId) {
        activeChildId = item.id
      }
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

function highlightCurrentReadingBlock(id: string) {
  const root = contentElement.value
  if (!root) return
  root
    .querySelectorAll('.is-current-reading')
    .forEach((el) => el.classList.remove('is-current-reading'))
  if (!id) return
  const el = document.getElementById(id)
  if (el && root.contains(el)) {
    el.classList.add('is-current-reading')
  }
}

function keepActiveNavVisible() {
  void nextTick(() => {
    const sidebar = document.getElementById('course-sidebar')
    const active = sidebar?.querySelector<HTMLElement>('.nav-sublink.active, .nav-link.active')
    if (!sidebar || !active) return
    const list = sidebar.querySelector<HTMLElement>('.chapter-nav-list') ?? sidebar
    const listRect = list.getBoundingClientRect()
    const actRect = active.getBoundingClientRect()
    if (actRect.top < listRect.top + 12 || actRect.bottom > listRect.bottom - 12) {
      active.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    }
  })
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

function toggleNavGroup(id: string) {
  expandedNav.value = { ...expandedNav.value, [id]: !expandedNav.value[id] }
}

function isNavGroupOpen(id: string) {
  return Boolean(expandedNav.value[id] || activeSection.value === id || navQuery.value.trim())
}

function isParentActive(link: { id: string; children?: unknown[] }) {
  return activeSection.value === link.id
}

function hasActiveChild(link: { id: string; children?: { id: string }[] }) {
  return Boolean(link.children?.some((child) => child.id === activeHeading.value))
}

function scrollToAnchor(id: string, closeSidebar = true) {
  const target = document.getElementById(id)
  if (!target || !contentElement.value?.contains(target)) {
    void mountAppendixNow().then(() => {
      const later = document.getElementById(id)
      if (later) scrollTargetIntoView(later)
    })
  } else {
    scrollTargetIntoView(target)
  }
  if (closeSidebar) sidebarOpen.value = false
}

function scrollTargetIntoView(target: HTMLElement) {
  const offset = window.innerWidth <= 768 ? 74 : 76
  lastProgrammaticScrollAt = Date.now()
  if (activeScrollAnimation) cancelAnimationFrame(activeScrollAnimation)
  activeScrollAnimation = 0
  const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - offset)
  const htmlEl = document.documentElement
  const prevBehavior = htmlEl.style.scrollBehavior
  htmlEl.style.scrollBehavior = 'auto'
  window.scrollTo(0, top)
  htmlEl.style.scrollBehavior = prevBehavior
  if (target.id) {
    history.replaceState(history.state, '', '#' + encodeURIComponent(target.id))
  }
  target.classList.remove('anchor-flash')
  void target.offsetWidth
  target.classList.add('anchor-flash')
  window.setTimeout(() => target.classList.remove('anchor-flash'), 1300)
  activeHeading.value = target.id
  activeSection.value = parentNavForHeading(target.id) || target.id
  highlightCurrentReadingBlock(target.id)
  keepActiveNavVisible()
}

function prefersReducedMotion() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}

async function scrollToRouteHash() {
  if (Date.now() - lastProgrammaticScrollAt < 1200) return
  const hash = route.hash ? decodeURIComponent(route.hash.slice(1)) : ''
  if (!hash) return
  await nextTick()
  let el = document.getElementById(hash)
  if (!el && course.value?.appendixHtml) {
    await mountAppendixNow()
    el = document.getElementById(hash)
  }
  if (el) {
    const y = el.getBoundingClientRect().top + window.scrollY - 72
    window.scrollTo({ top: Math.max(0, y), behavior: 'auto' })
  }
}

function scheduleAppendixMount() {
  const data = course.value
  if (!data?.appendixHtml || !data.appendixPlaceholder) return
  appendixTimer = setTimeout(() => {
    void mountAppendixNow()
  }, 260)
}

async function mountAppendixNow(): Promise<void> {
  if (appendixReady.value) return
  if (appendixMountPromise) return appendixMountPromise
  const data = course.value
  const root = contentElement.value
  if (!data?.appendixHtml || !root) return

  appendixMountPromise = new Promise<void>((resolve) => {
    const run = () => {
      appendixMountPromise = null
      const slot = root.querySelector<HTMLElement>('#course-appendix-slot')
      if (!slot || appendixReady.value || contentElement.value !== root) {
        resolve()
        return
      }
      slot.removeAttribute('data-appendix-loading')
      slot.innerHTML = data.appendixHtml!
      appendixReady.value = true
      enhanceCourseDom(slot)
      restoreQuizSelections()
      refreshNavTargets()
      void renderLatex(slot, () => slot.isConnected).catch(() => undefined)
      applyDoubleColumnPairs(root, layoutMode.value === 'double')
      resolve()
    }
    appendixTimer = setTimeout(run, 0)
  })
  return appendixMountPromise
}

function prepareReveals() {
  const root = contentElement.value
  if (!root || prefersReducedMotion()) return
  const targets = [...root.querySelectorAll<HTMLElement>(':scope > .quiz-container')].slice(0, 20)
  if (!targets.length || typeof IntersectionObserver === 'undefined') return
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        entry.target.classList.add('is-revealed')
        io.unobserve(entry.target)
      }
    },
    { rootMargin: '160px 0px 40px 0px', threshold: 0.01 },
  )
  targets.forEach((el) => {
    el.classList.add('reveal-target')
    revealedElements.push(el)
    io.observe(el)
  })
  const previous = cleanupCourseSpecific
  cleanupCourseSpecific = () => {
    previous?.()
    io.disconnect()
  }
}

async function renderMathFor(el: HTMLElement) {
  try {
    await renderLatex(el, () => contentElement.value === el)
  } catch {
    // Formula rendering is progressive; course text remains readable.
  }
}

function toggleCollapsibleHeader(header: HTMLElement) {
  if (
    header.classList.contains('section-header') ||
    header.dataset.actionHint === 'toggleSection'
  ) {
    const section = header.closest('.section')
    const collapsed = section?.classList.toggle('collapsed') ?? false
    header.setAttribute('aria-expanded', String(!collapsed))
    return
  }
  if (
    header.dataset.actionHint === 'toggleCard' ||
    (header.classList.contains('card-header') && header.closest('.is-collapsible-card'))
  ) {
    const card = header.parentElement
    const isOpen = card?.classList.toggle('open') ?? true
    header.classList.toggle('open', isOpen)
    header.setAttribute('aria-expanded', String(isOpen))
    const icon = header.querySelector('.expand-icon')
    if (icon) icon.textContent = isOpen ? '▼' : '▶'
    return
  }
  if (header.dataset.actionHint === 'toggleCollapse' || header.classList.contains('collapsible')) {
    const open = header.classList.toggle('open')
    header.nextElementSibling?.classList.toggle('show', open)
    header.setAttribute('aria-expanded', String(open))
  }
}

const OS_BUTTON_PATTERNS: [RegExp, string][] = [
  [/调度算法.*(?:计算|对比)|计算.*调度|^计算$/i, 'calcScheduling'],
  [/^(?:模拟|开始|运行).*置换/i, 'runPageReplace'],
  [/^(?:运行|检查|执行).*银行家/i, 'runBanker'],
  [/^(?:模拟|计算).*磁盘|开始.*调度/i, 'runDiskSched'],
  [/^载入教材例题$/, '__context_example'],
  [/^(?:添加|新增).*作业|^添加一行$/i, 'addSchedRow'],
]

function handleOsSimulatorButton(button: HTMLButtonElement): boolean {
  const root = contentElement.value
  if (!root || course.value?.id !== 'os') return false
  const text = (button.textContent ?? '').replace(/\s+/g, '')
  for (const [pattern, action] of OS_BUTTON_PATTERNS) {
    if (!pattern.test(text)) continue
    let resolved = action
    if (action === '__context_example') {
      if (button.parentElement?.querySelector('#bkResCount')) resolved = 'loadBankerExample'
      else if (button.parentElement?.querySelector('#pgSeq')) resolved = 'loadPageExample'
      else if (button.parentElement?.querySelector('#dkQueue')) resolved = 'loadDiskExample'
      else resolved = 'loadSchedExample'
    }
    handleOsAction(root, resolved)
    return true
  }
  return false
}

function handleSimulatorClickDelegate(event: MouseEvent) {
  const root = contentElement.value
  if (!root || course.value?.id !== 'os') return
  const btn = (event.target as HTMLElement).closest<HTMLButtonElement>('button')
  if (!btn || !root.contains(btn)) return
  if (btn.classList.contains('quiz-btn') || btn.hasAttribute('data-os-remove-row')) return
  if (handleOsSimulatorButton(btn)) {
    event.preventDefault()
    event.stopPropagation()
  }
}

function handleContentClick(event: MouseEvent) {
  const root = contentElement.value
  if (!root) return
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return
  const target = event.target as HTMLElement

  const anchor = target.closest<HTMLAnchorElement>('a[href]')
  if (anchor) {
    const rawHref = anchor.getAttribute('href') || ''
    if (anchor.hasAttribute('download') || isAttachmentUrl(rawHref)) {
      if (!auth.user) {
        event.preventDefault()
        void openProtectedAttachment(auth, rawHref, {
          fileName: anchor.getAttribute('download') || anchor.textContent?.trim() || undefined,
          download: anchor.hasAttribute('download'),
          reason: '请先登录账号后再查看或下载课程附件。',
        })
      }
      return
    }
    if (rawHref.startsWith('#') && rawHref.length > 1) {
      const id = decodeURIComponent(rawHref.slice(1))
      if (document.getElementById(id)) {
        event.preventDefault()
        scrollToAnchor(id)
      }
    }
    return
  }

  const copyBtn = target.closest<HTMLElement>('.code-copy-btn')
  if (copyBtn) {
    event.preventDefault()
    const block = copyBtn.closest('.code-block') ?? copyBtn.parentElement?.parentElement
    const pre = block?.querySelector('pre')
    if (pre) {
      void copyText(pre.innerText).then((ok) => {
        if (!ok) return
        const prev = copyBtn.textContent
        copyBtn.textContent = '已复制'
        copyBtn.classList.add('is-copied')
        window.setTimeout(() => {
          copyBtn.textContent = prev
          copyBtn.classList.remove('is-copied')
        }, 1400)
      })
    }
    return
  }

  const removeRow = target.closest<HTMLElement>('[data-os-remove-row]')
  if (removeRow) {
    event.preventDefault()
    removeRow.closest('tr')?.remove()
    return
  }

  const fillButton = target.closest<HTMLElement>('[data-action-hint="checkFill"]')
  if (fillButton) {
    event.preventDefault()
    checkFill(fillButton)
    return
  }
  const answerButton = target.closest<HTMLElement>('[data-action-hint="toggleAnswer"]')
  if (answerButton) {
    event.preventDefault()
    toggleEssayAnswer(answerButton)
    return
  }
  const quizButton = target.closest<HTMLElement>('[data-action-hint="checkQuiz"]')
  if (quizButton) {
    event.preventDefault()
    checkQuiz(quizButton)
    return
  }

  const header = target.closest<HTMLElement>(
    '.section-header, h3.collapsible, h4.collapsible, .chapter-header, .card-header, [data-action-hint="toggleSection"], [data-action-hint="toggleCollapse"], [data-action-hint="toggleCard"]',
  )
  if (header && root.contains(header)) {
    const selection = window.getSelection()
    if (selection && !selection.isCollapsed && selection.toString().length > 2) return
    event.preventDefault()
    toggleCollapsibleHeader(header)
  }
}

function handleContentChange(event: Event) {
  const target = event.target as HTMLElement
  if (!(target instanceof HTMLInputElement)) return
  if (target.closest('.quiz-options')) {
    saveQuizSelections()
    return
  }
  const root = contentElement.value
  if (!root || course.value?.id !== 'os') return
  if (target.id === 'bkResCount' || target.id === 'bkProcCount') {
    buildBankerTable(root)
  } else if (/^[pe]_\d+_\d+$/.test(target.id)) {
    root.querySelectorAll<HTMLElement>('[data-banker-n]').forEach((cell) => {
      const [i, j] = (cell.dataset.bankerN ?? '').split('_')
      const p = Number(root.querySelector<HTMLInputElement>(`#p_${i}_${j}`)?.value) || 0
      const e = Number(root.querySelector<HTMLInputElement>(`#e_${i}_${j}`)?.value) || 0
      cell.textContent = String(Math.max(0, e - p))
    })
  }
}

function handleQuizActionCapture(event: MouseEvent) {
  const button = (event.target as HTMLElement).closest<HTMLElement>('.quiz-btn')
  const container = button?.closest<HTMLElement>('.quiz-container')
  if (!button || !container) return
  if (
    !['software-engineering', 'image', 'graphics', 'database', 'marxism'].includes(
      course.value?.id ?? '',
    )
  )
    return
  const inline = button.getAttribute('data-action-hint')
  if (inline && !/^(?:checkQuiz|checkFill|toggleAnswer)$/.test(inline)) return
  event.preventDefault()
  event.stopPropagation()
  if (container.dataset.type === 'fill' || inline === 'checkFill') checkFill(button)
  else if (container.dataset.type === 'essay' || inline === 'toggleAnswer')
    toggleEssayAnswer(button)
  else if (container.dataset.correct !== undefined) checkQuiz(button)
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    try {
      const area = document.createElement('textarea')
      area.value = text
      area.style.position = 'fixed'
      area.style.opacity = '0'
      document.body.appendChild(area)
      area.select()
      const ok = document.execCommand('copy')
      area.remove()
      return ok
    } catch {
      return false
    }
  }
}

function checkFill(button: HTMLElement) {
  const container = button.closest<HTMLElement>('.quiz-container')
  const input = container?.querySelector<HTMLInputElement>('.fill-input')
  const result = container?.querySelector<HTMLElement>('.quiz-result')
  const answer = container?.querySelector<HTMLElement>('.fill-answer')
  if (!input || !result || !answer) return
  if (!input.value.trim()) {
    result.textContent = '请先填写答案'
    result.className = 'quiz-result quiz-wrong'
    return
  }
  answer.style.display = 'block'
  result.textContent = '已显示参考答案，请自行对照'
  result.className = 'quiz-result quiz-correct'
}

function toggleEssayAnswer(button: HTMLElement) {
  const answer = button
    .closest<HTMLElement>('.quiz-container')
    ?.querySelector<HTMLElement>('.essay-answer')
  if (!answer) return
  const willShow = answer.style.display === 'none' || getComputedStyle(answer).display === 'none'
  answer.style.display = willShow ? 'block' : 'none'
  button.textContent = willShow ? '隐藏参考答案' : '查看参考答案'
}

function checkQuiz(button: HTMLElement) {
  const container = button.closest<HTMLElement>('.quiz-container') ?? button.parentElement
  if (!container) return
  const result = container.querySelector<HTMLElement>('.quiz-result')
  const selected = container.querySelector<HTMLInputElement>('input:checked')
  if (!result) return
  if (!selected) {
    result.textContent = '请先选择一个答案'
    result.className = 'quiz-result quiz-wrong'
    result.style.display = 'block'
    return
  }
  const correct = Number(container.dataset.correct)
  const chosen = Number(selected.value)
  const labels = container.querySelectorAll('label')
  const isCorrect = chosen === correct
  const explain = container.dataset.explain?.trim()
  const verdict = isCorrect
    ? '回答正确'
    : `再想一想，正确答案是 ${labels[correct]?.textContent?.trim() ?? ''}`
  result.textContent = explain ? `${verdict}。解析：${explain}` : verdict
  result.className = `quiz-result ${isCorrect ? 'quiz-correct' : 'quiz-wrong'}`
  result.style.display = 'block'
  saveQuizSelections()
  if (!isCorrect) {
    const question =
      container.querySelector<HTMLElement>('.quiz-q')?.textContent?.trim() ?? '课程自测题'
    const entry: WrongAnswer = {
      page: course.value?.name ?? document.title,
      question,
      userAnswer: labels[chosen]?.textContent?.trim() ?? '',
      correctAnswer: labels[correct]?.textContent?.trim() ?? '',
      time: Date.now(),
    }
    wrongAnswers.value = [...wrongAnswers.value, entry]
    localStorage.setItem('wrong_answers', JSON.stringify(wrongAnswers.value))
  }
}

function saveQuizSelections() {
  const root = contentElement.value
  if (!root || !course.value) return
  const answers: Record<number, string> = {}
  root.querySelectorAll<HTMLElement>('.quiz-container').forEach((box, index) => {
    const sel = box.querySelector<HTMLInputElement>('input:checked')
    if (sel) answers[index] = sel.value
  })
  try {
    localStorage.setItem(`quiz_progress_${course.value.id}`, JSON.stringify(answers))
  } catch {
    // Ignore storage quota errors.
  }
}

function restoreQuizSelections() {
  const root = contentElement.value
  if (!root || !course.value) return
  try {
    const saved = JSON.parse(
      localStorage.getItem(`quiz_progress_${course.value.id}`) || '{}',
    ) as Record<number, string>
    root.querySelectorAll<HTMLElement>('.quiz-container').forEach((box, index) => {
      const value = saved[index]
      if (value === undefined) return
      const radio = box.querySelector<HTMLInputElement>(`input[value="${value}"]`)
      if (radio) radio.checked = true
    })
  } catch {
    // Ignore malformed state.
  }
}

function loadWrongAnswers(): WrongAnswer[] {
  try {
    const value = JSON.parse(localStorage.getItem('wrong_answers') || '[]')
    return Array.isArray(value) ? value : []
  } catch {
    return []
  }
}
function reloadPage() {
  window.location.reload()
}

function clearWrongAnswers() {
  wrongAnswers.value = []
  localStorage.setItem('wrong_answers', '[]')
}

function findInPage() {
  const keyword = searchQuery.value.trim().toLocaleLowerCase('zh-CN')
  if (!keyword || !contentElement.value) return
  const candidates = contentElement.value.querySelectorAll<HTMLElement>('h1, h2, h3, h4, p, li, td')
  const match = [...candidates].find((el) =>
    (el.textContent?.toLocaleLowerCase('zh-CN') ?? '').includes(keyword),
  )
  if (match) {
    match.closest('.section.collapsed')?.classList.remove('collapsed')
    match.closest('.is-collapsible-card:not(.open)')?.classList.add('open')
    match.closest('.collapsible-content:not(.show)')?.classList.add('show')
    match.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' })
    match.classList.add('anchor-flash')
    window.setTimeout(() => match.classList.remove('anchor-flash'), 1600)
  }
  searchOpen.value = false
}

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
}

function handleKeydown(event: KeyboardEvent) {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'f') {
    event.preventDefault()
    searchOpen.value = true
    return
  }
  if (event.key === 'Escape') {
    searchOpen.value = false
    sidebarOpen.value = false
    return
  }
  if ((event.key === 'Enter' || event.key === ' ') && event.target instanceof HTMLElement) {
    const header = event.target.closest<HTMLElement>('.section-header, .collapsible, .card-header')
    if (header && contentElement.value?.contains(header)) {
      event.preventDefault()
      toggleCollapsibleHeader(header)
    }
  }
}

function handleResize() {
  const nowDesktop = window.innerWidth >= 1180
  if (nowDesktop && !isDesktop.value && window.innerWidth >= 1700) layoutMode.value = 'double'
  isDesktop.value = nowDesktop
  sidebarOpen.value = nowDesktop
  refreshNavTargets()
}

function handleWindowScroll() {
  updateProgress()
  updateActiveSection()
}

onMounted(() => {
  window.addEventListener('scroll', handleWindowScroll, { passive: true })
  window.addEventListener('resize', handleResize)
  window.addEventListener('keydown', handleKeydown)
  updateProgress()
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', handleWindowScroll)
  window.removeEventListener('resize', handleResize)
  window.removeEventListener('keydown', handleKeydown)
  unbindContentEvents()
  cancelAnimationFrame(progressFrame)
  cleanupEnhancements()
  styleEl?.remove()
})
</script>

<template>
  <div
    v-if="course"
    class="course-shell"
    :class="{ 'sidebar-pinned': sidebarOpen && isDesktop }"
    :style="{ '--course-accent': course.accent, '--course-soft': course.softAccent }"
  >
    <div ref="progressBar" class="reading-progress" style="transform: scaleX(0)" />
    <aside
      v-show="sidebarOpen"
      id="course-sidebar"
      class="course-sidebar course-drawer course-persistent-sidebar"
      :class="{ open: sidebarOpen }"
      aria-label="课程目录抽屉"
    >
      <div class="drawer-top-actions">
        <span>课程目录</span>
        <button
          type="button"
          class="drawer-close"
          aria-label="收起目录"
          @click="sidebarOpen = false"
        >
          <X :size="18" />
        </button>
      </div>
      <RouterLink class="course-back" to="/"><ArrowLeft :size="17" />全部课程</RouterLink>
      <div class="course-drawer-title">
        <strong>{{ course.name }}</strong><span>{{ course.description }}</span>
      </div>
      <div class="sidebar-tools">
        <button type="button" @click="searchOpen = true">
          <Search :size="17" />页内搜索<kbd>Ctrl F</kbd>
        </button>
      </div>
      <nav class="chapter-nav" aria-label="章节目录">
        <div v-if="course.nav.length > 12" class="nav-filter">
          <ListTree :size="14" aria-hidden="true" />
          <input v-model="navQuery" type="search" placeholder="筛选章节…" aria-label="筛选目录" />
        </div>
        <div class="chapter-nav-list">
          <div
            v-for="link in filteredNav"
            :key="link.id"
            class="nav-item"
            :class="{
              'has-children': link.children?.length,
              expanded: isNavGroupOpen(link.id),
            }"
          >
            <div class="nav-row">
              <button
                type="button"
                class="nav-link"
                :class="{
                  active: isParentActive(link),
                  'has-active-child': hasActiveChild(link),
                }"
                @click="scrollToAnchor(link.id)"
              >
                <span>{{ cleanLabel(link.label) }}</span>
              </button>
              <button
                v-if="link.children?.length"
                type="button"
                class="nav-toggle"
                :aria-expanded="isNavGroupOpen(link.id)"
                :aria-label="`展开或收起 ${cleanLabel(link.label)}`"
                @click="toggleNavGroup(link.id)"
              >
                <ChevronDown :size="15" />
              </button>
              <ChevronRight v-else class="nav-leaf-icon" :size="14" aria-hidden="true" />
            </div>
            <div v-if="link.children?.length" class="nav-children">
              <button
                v-for="child in link.children"
                :key="child.id"
                type="button"
                class="nav-sublink"
                :class="{ active: activeHeading === child.id }"
                @click="scrollToAnchor(child.id)"
              >
                {{ cleanLabel(child.label) }}
              </button>
            </div>
          </div>
        </div>
      </nav>
      <div class="sidebar-foot">
        <BookOpen :size="16" /><span>阅读进度</span><strong ref="progressText">0%</strong>
      </div>
    </aside>
    <button
      v-if="sidebarOpen && !isDesktop"
      class="sidebar-scrim"
      type="button"
      aria-label="关闭目录"
      @click="sidebarOpen = false"
    />

    <main id="main-content" class="course-main" :class="[course.id, 'layout-' + layoutMode]">
      <div class="course-topbar-bar">
        <div class="course-topbar-inner">
          <div class="topbar-left">
            <button
              v-if="!isDesktop"
              type="button"
              class="topbar-nav-btn"
              :aria-expanded="sidebarOpen"
              aria-controls="course-sidebar"
              @click="sidebarOpen = !sidebarOpen"
            >
              <X v-if="sidebarOpen" :size="16" /><Menu v-else :size="16" />
              <span>{{ sidebarOpen && isDesktop ? '隐藏目录' : '目录' }}</span>
            </button>
            <button
              type="button"
              class="topbar-locate"
              :title="activeLabel || course.shortName"
              @click="scrollToAnchor(activeSection || course.nav[0]?.id || '')"
            >
              <BookOpen :size="14" aria-hidden="true" />
              <span>{{ activeLabel || course.shortName }}</span>
            </button>
          </div>
          <div class="topbar-actions">
            <CommunityPanel :resource="`course/${course.id}`" :source="contentElement" />
            <div class="layout-switch" role="group" aria-label="阅读栏数">
              <button
                type="button"
                :class="{ active: layoutMode === 'single' }"
                title="单栏阅读"
                @click="layoutMode = 'single'"
              >
                单栏
              </button>
              <button
                type="button"
                :class="{ active: layoutMode === 'double' }"
                title="超宽屏双栏阅读（并排更多知识点）"
                @click="layoutMode = 'double'"
              >
                双栏
              </button>
            </div>
          </div>
        </div>
      </div>
      <div class="course-topbar-spacer" aria-hidden="true"></div>
      <template v-if="course.html">
        <div
          :key="course.id"
          ref="contentElement"
          class="course-content"
          v-html="course.initialHtml || course.html"
        />
        <AlgorithmTrainer v-if="course.id === 'algorithm'" />
      </template>
      <section v-else class="special-course">
        <span class="special-icon"><CourseIcon :name="course.icon" :size="34" /></span>
        <p class="eyebrow">专项学习空间</p>
        <h1>{{ course.name }}</h1>
        <p>{{ course.description }}</p>
        <div class="migration-note">
          <Check :size="19" /><span>题库数据已保留，专项交互界面正在迁移到 Vue 3。</span>
        </div>
        <button class="secondary-button" type="button" @click="router.push('/')">
          <ArrowLeft :size="17" />返回课程库
        </button>
      </section>
      <div class="course-comments-wrap">
        <CommentSection :page-path="route.path" heading="课程讨论" />
      </div>
    </main>

    <button
      v-show="showBackTop"
      id="backTop"
      class="back-to-top"
      type="button"
      aria-label="返回顶部"
      @click="scrollToTop"
    >
      <ArrowUp :size="19" />
    </button>
    <button
      class="wrong-book-button"
      type="button"
      :aria-expanded="wrongBookOpen"
      aria-controls="wrong-book-panel"
      @click="wrongBookOpen = !wrongBookOpen"
    >
      <BookX :size="19" /><span v-if="wrongAnswers.length">{{ wrongAnswers.length }}</span>
    </button>
    <aside v-if="wrongBookOpen" id="wrong-book-panel" class="wrong-book-panel" aria-label="错题本">
      <div class="wrong-book-heading">
        <div>
          <small>复习工具</small>
          <h2>错题本</h2>
        </div>
        <button type="button" aria-label="关闭错题本" @click="wrongBookOpen = false">
          <X :size="18" />
        </button>
      </div>
      <div v-if="wrongAnswers.length" class="wrong-book-list">
        <article
          v-for="(item, index) in [...wrongAnswers].reverse()"
          :key="`${item.time}-${index}`"
        >
          <small>{{ item.page }}</small><strong>{{ item.question }}</strong>
          <p><span>你的答案</span>{{ item.userAnswer || '未记录' }}</p>
          <p class="correct-answer"><span>正确答案</span>{{ item.correctAnswer }}</p>
        </article>
      </div>
      <div v-else class="wrong-book-empty">
        <BookX :size="28" />
        <p>还没有错题记录</p>
        <span>课程自测中的错误答案会自动收录在这里。</span>
      </div>
      <button
        v-if="wrongAnswers.length"
        class="clear-wrong-book"
        type="button"
        @click="clearWrongAnswers"
      >
        <Trash2 :size="16" />清空错题本
      </button>
    </aside>
    <div v-if="searchOpen" class="search-dialog-backdrop" @click.self="searchOpen = false">
      <form class="search-dialog" role="search" @submit.prevent="findInPage">
        <Search :size="20" /><label class="sr-only" for="page-search">在当前课程内搜索</label>
        <input
          id="page-search"
          v-model="searchQuery"
          autofocus
          type="search"
          placeholder="搜索当前课程…"
        />
        <button type="button" aria-label="关闭搜索" @click="searchOpen = false">
          <X :size="19" />
        </button>
      </form>
    </div>
  </div>
  <main v-else id="main-content" class="empty-state">
    <BookOpen :size="34" />
    <h1>{{ loadFailed ? '课程加载失败' : '课程未找到' }}</h1>
    <button v-if="loadFailed" class="secondary-button" type="button" @click="reloadPage">
      重新加载
    </button>
    <RouterLink class="primary-button" to="/"><ArrowLeft :size="18" />返回课程库</RouterLink>
  </main>
</template>
