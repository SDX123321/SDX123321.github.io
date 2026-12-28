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
import { ArrowLeft } from 'lucide-vue-next'
import CourseTocSidebar from '../components/course/CourseTocSidebar.vue'
import CourseTopBar from '../components/course/CourseTopBar.vue'
import CourseWrongBook from '../components/course/CourseWrongBook.vue'
import CourseSearchDialog from '../components/course/CourseSearchDialog.vue'
import { useCourseToc } from '../composables/useCourseToc'
import type { WrongAnswer } from '../components/course/CourseWrongBook.vue'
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
const isDesktop = ref(typeof window !== 'undefined' ? window.innerWidth >= 1024 : false)
const sidebarOpen = ref(typeof window !== 'undefined' ? window.innerWidth >= 1024 : true)
const layoutMode = ref<'single' | 'double'>(
  typeof window !== 'undefined' && window.innerWidth >= 1700 ? 'double' : 'single',
)
const searchOpen = ref(false)
const searchQuery = ref('')
const appendixReady = ref(false)

const course = computed(() => props.course)
const toc = useCourseToc(course, contentElement)
const { expandedNav, navQuery, activeSection, activeHeading, activeLabel, showBackTop } = toc

const wrongAnswers = ref<WrongAnswer[]>(loadWrongAnswers())

let styleEl: HTMLStyleElement | undefined
let appendixTimer: ReturnType<typeof setTimeout> | undefined
let appendixMountPromise: Promise<void> | null = null
let boundContentElement: HTMLElement | null = null
let revealedElements: HTMLElement[] = []
let revealObserver: IntersectionObserver | undefined
let cleanupCourseSpecific: (() => void) | undefined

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
    sidebarOpen.value = window.innerWidth >= 1024
    toc.initExpanded()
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
    toc.refreshNavTargets()
    prepareReveals()
    el.querySelectorAll<HTMLElement>('[data-closure-lab]').forEach((slot) => {
      if (slot.dataset.labMounted) return
      slot.dataset.labMounted = 'true'
      mountClosureLab(slot)
    })
    if (course.value.id === 'dsp') mountDspVisuals(el)
    else if (course.value.id === 'os' && el.querySelector('#bankerTables')) buildBankerTable(el)
    void renderLatex(el, () => contentElement.value === el)
      .catch(() => undefined)
      .then(() => {
        if (contentElement.value !== el) return
        scheduleAppendixMount()
        void scrollToRouteHash()
        toc.updateActiveSection()
        toc.updateProgress()
      })
  },
  { flush: 'post' },
)

watch(
  () => route.hash,
  () => {
    if (course.value && route.hash) void scrollToRouteHash()
  },
)

watch(layoutMode, (mode) => {
  void nextTick(() => applyDoubleColumnPairs(contentElement.value, mode === 'double'))
})

function applyDoubleColumnPairs(root: HTMLElement | null, enabled: boolean) {
  if (!root) return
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
    for (let i = 0; i < group.length; i += 2) {
      const chunk = group.slice(i, i + 2)
      const wrapper = document.createElement('div')
      wrapper.className = 'double-pair-row'
      chunk[0].parentNode?.insertBefore(wrapper, chunk[0])
      chunk.forEach((node) => wrapper.appendChild(node))
    }
    group = []
  }
  for (const el of [...root.children]) {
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
  cleanupCourseSpecific?.()
  cleanupCourseSpecific = undefined
  toc.resetTracking()
  unbindContentEvents()
  revealedElements.forEach((el) => el.classList.remove('reveal-target', 'is-revealed'))
  revealedElements = []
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

function navigateTo(id: string) {
  const target = document.getElementById(id)
  if (!target || !contentElement.value?.contains(target)) {
    void mountAppendixNow().then(() => toc.scrollToAnchor(id))
  } else {
    toc.scrollToAnchor(id)
  }
  if (!isDesktop.value) sidebarOpen.value = false
}

function handleNeedAppendix() {
  void mountAppendixNow()
}

function toggleGroup(id: string) {
  expandedNav.value = { ...expandedNav.value, [id]: !expandedNav.value[id] }
}

async function scrollToRouteHash() {
  const hash = route.hash ? decodeURIComponent(route.hash.slice(1)) : ''
  if (!hash) return
  await nextTick()
  let el = document.getElementById(hash)
  if (!el && course.value?.appendixHtml) {
    await mountAppendixNow()
    el = document.getElementById(hash)
  }
  if (el) {
    const y = el.getBoundingClientRect().top + window.scrollY - 76
    const htmlEl = document.documentElement
    const prev = htmlEl.style.scrollBehavior
    htmlEl.style.scrollBehavior = 'auto'
    window.scrollTo(0, Math.max(0, y))
    htmlEl.style.scrollBehavior = prev
  }
}

function scheduleAppendixMount() {
  if (!course.value?.appendixHtml) return
  appendixTimer = setTimeout(() => void mountAppendixNow(), 260)
}

async function mountAppendixNow(): Promise<void> {
  if (appendixReady.value) return
  if (appendixMountPromise) return appendixMountPromise
  const data = course.value
  const root = contentElement.value
  if (!data?.appendixHtml || !root) return
  appendixMountPromise = new Promise<void>((resolve) => {
    appendixTimer = setTimeout(() => {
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
      toc.refreshNavTargets()
      void renderLatex(slot, () => slot.isConnected).catch(() => undefined)
      applyDoubleColumnPairs(root, layoutMode.value === 'double')
      resolve()
    }, 0)
  })
  return appendixMountPromise
}

function prepareReveals() {
  const root = contentElement.value
  if (!root || prefersReducedMotion() || typeof IntersectionObserver === 'undefined') return
  const targets = [...root.querySelectorAll<HTMLElement>(':scope > .quiz-container')].slice(0, 16)
  if (!targets.length) return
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
  revealObserver = io
}

function prefersReducedMotion() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}

function toggleCollapsibleHeader(header: HTMLElement) {
  if (
    header.classList.contains('section-header') ||
    header.dataset.actionHint === 'toggleSection'
  ) {
    const section = header.closest('.section')
    header.setAttribute('aria-expanded', String(!(section?.classList.toggle('collapsed') ?? false)))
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

function handleSimulatorClickDelegate(event: MouseEvent) {
  const root = contentElement.value
  if (!root || course.value?.id !== 'os') return
  const btn = (event.target as HTMLElement).closest<HTMLButtonElement>('button')
  if (
    !btn ||
    !root.contains(btn) ||
    btn.classList.contains('quiz-btn') ||
    btn.hasAttribute('data-os-remove-row')
  )
    return
  const text = (btn.textContent ?? '').replace(/\s+/g, '')
  for (const [pattern, action] of OS_BUTTON_PATTERNS) {
    if (!pattern.test(text)) continue
    let resolved = action
    if (action === '__context_example') {
      if (btn.parentElement?.querySelector('#bkResCount')) resolved = 'loadBankerExample'
      else if (btn.parentElement?.querySelector('#pgSeq')) resolved = 'loadPageExample'
      else if (btn.parentElement?.querySelector('#dkQueue')) resolved = 'loadDiskExample'
      else resolved = 'loadSchedExample'
    }
    event.preventDefault()
    event.stopPropagation()
    handleOsAction(root, resolved)
    return
  }
}

function handleContentClick(event: MouseEvent) {
  const root = contentElement.value
  if (!root || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return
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
        navigateTo(id)
      }
    }
    return
  }

  const copyBtn = target.closest<HTMLElement>('.code-copy-btn')
  if (copyBtn) {
    event.preventDefault()
    const pre = (
      copyBtn.closest('.code-block') ?? copyBtn.parentElement?.parentElement
    )?.querySelector('pre')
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

  const actionTarget = target.closest<HTMLElement>('[data-action-hint]')
  if (actionTarget) {
    const hint = actionTarget.dataset.actionHint
    if (hint === 'checkFill') {
      event.preventDefault()
      checkFill(actionTarget)
      return
    }
    if (hint === 'toggleAnswer') {
      event.preventDefault()
      toggleEssayAnswer(actionTarget)
      return
    }
    if (hint === 'checkQuiz') {
      event.preventDefault()
      checkQuiz(actionTarget)
      return
    }
  }

  const header = target.closest<HTMLElement>(
    '.section-header, h3.collapsible, h4.collapsible, .chapter-header, .card-header',
  )
  if (header && root.contains(header)) {
    const sel = window.getSelection()
    if (sel && !sel.isCollapsed && sel.toString().length > 2) return
    event.preventDefault()
    toggleCollapsibleHeader(header)
  }
}

function handleContentChange(event: Event) {
  const target = event.target as HTMLInputElement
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
    wrongAnswers.value = [
      ...wrongAnswers.value,
      {
        page: course.value?.name ?? document.title,
        question,
        userAnswer: labels[chosen]?.textContent?.trim() ?? '',
        correctAnswer: labels[correct]?.textContent?.trim() ?? '',
        time: Date.now(),
      },
    ]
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
    /* ignore */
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
    /* ignore */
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

function clearWrongAnswers() {
  wrongAnswers.value = []
  localStorage.setItem('wrong_answers', '[]')
}

function reloadPage() {
  window.location.reload()
}

function findInPage() {
  const keyword = searchQuery.value.trim().toLocaleLowerCase('zh-CN')
  if (!keyword || !contentElement.value) return
  const match = [
    ...contentElement.value.querySelectorAll<HTMLElement>('h1, h2, h3, h4, p, li, td'),
  ].find((el) => (el.textContent?.toLocaleLowerCase('zh-CN') ?? '').includes(keyword))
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
    if (!isDesktop.value) sidebarOpen.value = false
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
  isDesktop.value = window.innerWidth >= 1024
  sidebarOpen.value = isDesktop.value
  toc.refreshNavTargets()
}

function handleWindowScroll() {
  toc.updateProgress()
  toc.updateActiveSection()
}

onMounted(() => {
  window.addEventListener('scroll', handleWindowScroll, { passive: true })
  window.addEventListener('resize', handleResize)
  window.addEventListener('keydown', handleKeydown)
  window.addEventListener('course:need-appendix', handleNeedAppendix)
  toc.updateProgress()
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', handleWindowScroll)
  window.removeEventListener('resize', handleResize)
  window.removeEventListener('keydown', handleKeydown)
  window.removeEventListener('course:need-appendix', handleNeedAppendix)
  unbindContentEvents()
  toc.cancelFrames()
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
    <div
      :ref="
        (el) => {
          toc.progressBar.value = el as HTMLElement | null
        }
      "
      class="reading-progress"
      style="transform: scaleX(0)"
    />

    <CourseTocSidebar
      :course="course"
      :open="sidebarOpen"
      :is-desktop="isDesktop"
      :active-section="activeSection"
      :active-heading="activeHeading"
      :nav-query="navQuery"
      :expanded-nav="expandedNav"
      @update:nav-query="navQuery = $event"
      @close="sidebarOpen = false"
      @open-search="searchOpen = true"
      @navigate="navigateTo"
      @toggle-group="toggleGroup"
    >
      <template #footer>
        <div class="sidebar-foot">
          <span>阅读进度</span
          ><strong
            :ref="
              (el) => {
                toc.progressText.value = el as HTMLElement | null
              }
            "
            >0%</strong
          >
        </div>
      </template>
    </CourseTocSidebar>

    <button
      v-if="sidebarOpen && !isDesktop"
      class="sidebar-scrim"
      type="button"
      aria-label="关闭目录"
      @click="sidebarOpen = false"
    />

    <main id="main-content" class="course-main" :class="[course.id, 'layout-' + layoutMode]">
      <CourseTopBar
        :course="course"
        :is-desktop="isDesktop"
        :sidebar-open="sidebarOpen"
        :active-label="activeLabel"
        :layout-mode="layoutMode"
        :content-element="contentElement"
        @toggle-sidebar="sidebarOpen = !sidebarOpen"
        @update:layout-mode="layoutMode = $event"
        @locate-current="navigateTo(activeSection || course.nav[0]?.id || '')"
      />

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
        <p class="eyebrow">专项学习空间</p>
        <h1>{{ course.name }}</h1>
        <p>{{ course.description }}</p>
        <div class="migration-note"><span>题库数据已保留，专项交互界面正在迁移。</span></div>
        <button class="secondary-button" type="button" @click="router.push('/')">
          <ArrowLeft :size="17" />返回课程库
        </button>
      </section>
      <div v-if="course.html" class="course-comments-wrap">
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
      ↑
    </button>

    <CourseWrongBook
      :items="wrongAnswers"
      :page-label="course.shortName"
      @clear="clearWrongAnswers"
    />

    <CourseSearchDialog
      v-model:query="searchQuery"
      :open="searchOpen"
      @close="searchOpen = false"
      @submit="findInPage"
    />
  </div>
  <main v-else id="main-content" class="empty-state">
    <h1>{{ loadFailed ? '课程加载失败' : '课程未找到' }}</h1>
    <button v-if="loadFailed" class="secondary-button" type="button" @click="reloadPage">
      重新加载
    </button>
    <RouterLink class="primary-button" to="/"><ArrowLeft :size="18" />返回课程库</RouterLink>
  </main>
</template>
