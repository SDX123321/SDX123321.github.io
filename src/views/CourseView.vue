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
import { ArrowLeft, ArrowUp } from 'lucide-vue-next'
import CourseTocSidebar from '../components/course/CourseTocSidebar.vue'
import CourseTopBar from '../components/course/CourseTopBar.vue'
import CourseWrongBook from '../components/course/CourseWrongBook.vue'
import CourseSearchDialog from '../components/course/CourseSearchDialog.vue'
import UiIconButton from '../components/ui/UiIconButton.vue'
import { useCourseToc } from '../composables/useCourseToc'
import { useCourseQuiz } from '../composables/useCourseQuiz'
import { useCourseContentEnhancer } from '../composables/useCourseContentEnhancer'
import { useAuth } from '../composables/useAuth'
import type { CourseContent } from '../data/course-content'
import CommentSection from '../features/comments/CommentSection.vue'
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

const course = computed(() => props.course)
const courseIdRef = computed(() => course.value?.id ?? '')
const courseNameRef = computed(() => course.value?.name ?? '')
const quiz = useCourseQuiz(courseIdRef, courseNameRef)
const toc = useCourseToc(course, contentElement)
const {
  expandedNav,
  navQuery,
  activeSection,
  activeHeading,
  activeLeafId,
  expandedLeaves,
  peerHeadingIds,
  activeLabel,
  showBackTop,
} = toc

let styleEl: HTMLStyleElement | undefined

const enhancer = useCourseContentEnhancer({
  root: contentElement,
  courseId: () => courseIdRef.value,
  courseName: () => courseNameRef.value,
  appendixRaw: () => props.course?.appendixRaw,
  layoutMode,
  auth,
  quiz,
  onNavReady: () => {
    toc.refreshNavTargets()
    toc.updateActiveSection()
  },
  onCardHover: (id) => toc.setHoverCard(id),
  onCardFocus: (id) => toc.pinCard(id),
  onCardLeave: () => toc.clearHoverCard(),
})

watch(
  course,
  (next, _, onCleanup) => {
    styleEl?.remove()
    styleEl = undefined
    if (!next) return
    if (next.stylesheet) {
      styleEl = document.createElement('style')
      styleEl.dataset.courseStyle = next.id
      styleEl.textContent = next.stylesheet
      document.head.prepend(styleEl)
    }
    sidebarOpen.value = window.innerWidth >= 1024
    toc.initExpanded()
    try {
      localStorage.setItem('review_recent_course', next.id)
    } catch {
      /* ignore */
    }
    onCleanup(() => {
      styleEl?.remove()
      styleEl = undefined
    })
  },
  { immediate: true },
)

watch(
  (): [HTMLElement | null, string] => [contentElement.value, course.value?.id ?? ''],
  ([el, id], old) => {
    if (!el || !course.value) return
    if (!old || old[0] !== el || old[1] !== id) {
      enhancer.cleanup()
      toc.resetTracking()
    }
    void enhancer.enhanceMain(el)
    if (route.hash) void scrollToRouteHash()
  },
  { flush: 'post', immediate: true },
)

watch(layoutMode, (mode) => {
  void nextTick(() => {
    enhancer.applyDoubleColumnPairs(contentElement.value, mode === 'double')
    requestAnimationFrame(() => {
      toc.refreshNavTargets()
      toc.updateActiveSection()
    })
  })
})

watch(
  () => route.params.section,
  (sectionParam) => {
    if (!sectionParam || Array.isArray(sectionParam)) return
    const first = decodeURIComponent(sectionParam.split('/').filter(Boolean)[0] ?? '')
    if (first) window.setTimeout(() => void navigateTo(first), 80)
  },
)

watch(
  () => route.hash,
  (hash) => {
    if (!hash) return
    if (route.name === 'course-section') {
      const sectionId = String(route.params.section ?? '')
        .split('/')
        .filter(Boolean)[0]
      if (sectionId) void navigateTo(decodeURIComponent(sectionId))
    }
    void scrollToRouteHash()
  },
)

async function navigateTo(id: string) {
  if (!id) return
  toc.scrollToAnchor(id)
  if (!isDesktop.value) sidebarOpen.value = false
}

async function scrollToRouteHash() {
  const hash = route.hash ? decodeURIComponent(route.hash.slice(1)) : ''
  if (!hash) return
  await nextTick()
  const el = document.getElementById(hash)
  if (el) {
    await enhancer.mountAppendix()
    requestAnimationFrame(() => toc.scrollToAnchor(hash))
  } else {
    await enhancer.mountAppendix()
    toc.scrollToAnchor(hash)
  }
}

function onCustomAnchorNavigate(event: Event) {
  const id = (event as CustomEvent<string>).detail
  if (id) void navigateTo(id)
}

function onNeedAppendix() {
  void enhancer.mountAppendix()
}

function onAnchorScrolled() {
  enhancer.ensureAppendixNearViewport()
}

function toggleGroup(id: string) {
  toc.toggleGroup(id)
}

function findInPage() {
  const keyword = searchQuery.value.trim().toLocaleLowerCase('zh-CN')
  const root = contentElement.value
  if (!keyword || !root) return
  const blocks = root.querySelectorAll<HTMLElement>('h1, h2, h3, h4, p, li, td')
  for (const el of blocks) {
    if (!(el.textContent?.toLocaleLowerCase('zh-CN') ?? '').includes(keyword)) continue
    el.closest('.section.collapsed')?.classList.remove('collapsed')
    el.scrollIntoView({
      behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      block: 'center',
    })
    el.classList.add('anchor-flash')
    window.setTimeout(() => el.classList.remove('anchor-flash'), 1600)
    break
  }
  searchOpen.value = false
}

function scrollToTop() {
  window.scrollTo({
    top: 0,
    behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
  })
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
      enhancer.toggleCollapsibleHeader(header)
    }
  }
}

function handleResize() {
  const desktop = window.innerWidth >= 1024
  if (desktop !== isDesktop.value) {
    isDesktop.value = desktop
    sidebarOpen.value = desktop
  }
  if (window.innerWidth < 1440 && layoutMode.value === 'double') {
    enhancer.applyDoubleColumnPairs(contentElement.value, false)
  } else if (layoutMode.value === 'double') {
    enhancer.applyDoubleColumnPairs(contentElement.value, true)
  }
}

function reloadPage() {
  window.location.reload()
}

onMounted(() => {
  window.addEventListener('scroll', toc.updateActiveSection, { passive: true })
  window.addEventListener('resize', handleResize)
  window.addEventListener('keydown', handleKeydown)
  window.addEventListener('course:need-appendix', onNeedAppendix)
  window.addEventListener('course:anchor-scrolled', onAnchorScrolled)
  window.addEventListener('course:navigate-anchor', onCustomAnchorNavigate)
  if (route.hash) window.setTimeout(() => void scrollToRouteHash(), 80)
  else if (route.name === 'course-section' && route.params.section) {
    const raw = route.params.section
    const seg = Array.isArray(raw) ? raw[0] : String(raw).split('/')[0]
    if (seg) window.setTimeout(() => void navigateTo(decodeURIComponent(seg)), 80)
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', toc.updateActiveSection)
  window.removeEventListener('resize', handleResize)
  window.removeEventListener('keydown', handleKeydown)
  window.removeEventListener('course:need-appendix', onNeedAppendix)
  window.removeEventListener('course:anchor-scrolled', onAnchorScrolled)
  window.removeEventListener('course:navigate-anchor', onCustomAnchorNavigate)
  enhancer.cleanup()
  toc.resetTracking()
  toc.cancelFrames()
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
      :active-leaf-id="activeLeafId"
      :expanded-leaves="expandedLeaves"
      :peer-heading-ids="peerHeadingIds"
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
        @locate-current="navigateTo(activeHeading || activeSection || course.nav[0]?.id || '')"
      />

      <template v-if="course.initialHtml || course.html">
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
        <button class="secondary-button" type="button" @click="router.push('/')">
          <ArrowLeft :size="17" />返回课程库
        </button>
      </section>
      <div v-if="course.initialHtml || course.html" class="course-comments-wrap">
        <CommentSection :page-path="route.path" heading="课程讨论" />
      </div>
    </main>

    <div v-show="showBackTop" class="eds-back-top">
      <UiIconButton label="返回顶部" @click="scrollToTop">
        <ArrowUp :size="17" />
      </UiIconButton>
    </div>

    <CourseWrongBook
      :items="quiz.wrongAnswers.value"
      :page-label="course.shortName"
      @clear="quiz.clearWrongAnswers"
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
