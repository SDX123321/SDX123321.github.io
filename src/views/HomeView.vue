<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BookOpenCheck,
  Clock3,
  Search,
  Target,
  TrendingUp,
} from 'lucide-vue-next'
import LoadingIndicator from '../components/LoadingIndicator.vue'
import ExamQuery from '../features/exam/ExamQuery.vue'
import CommentSection from '../features/comments/CommentSection.vue'
import { prefersReducedMotion, waitForIntroReady } from '../composables/useBootIntro'
import { observeReveals, unobserveReveals } from '../composables/useScrollReveal'
import { courses } from '../data/courses'
import { getCoursePlan, subscribeCoursePlan, type ExamPlanItem } from '../features/exam/coursePlan'
import '../styles/home.css'
import '../styles/home-header-refine.css'

const root = ref<HTMLElement | null>(null)
const heroTitle = ref<HTMLElement | null>(null)
const universityCourses = courses.filter((course) => course.id !== 'gaokao')
const searchableCourses = universityCourses.map((course) => ({
  course,
  keywords: [course.name, course.shortName, course.description, ...course.tags]
    .join(' ')
    .toLocaleLowerCase('zh-CN'),
}))
const query = ref('')
const courseCategory = ref<'all' | 'freshman' | 'sophomore'>('all')
const NEW_COURSE_CATEGORY = {
  freshman: [
    'calculus',
    'university-physics',
    'physics-lab',
    'discrete',
    'modern-history',
    'cet6',
    'culture',
    'probability',
    'marxism',
    'maogai',
  ],
  sophomore: [
    'data-structures',
    'computer-organization',
    'computer-networks',
    'signals',
    'os',
    'algorithm',
    'dsp',
    'software-engineering',
    'database',
    'graphics',
    'image',
    'machine-learning',
  ],
}
const courseCategoryOptions = [
  { value: 'all' as const, label: '全部' },
  { value: 'freshman' as const, label: '大一公共与基础' },
  { value: 'sophomore' as const, label: '大二专业与核心' },
]
const searchInput = ref<HTMLInputElement | null>(null)
const resultsHeading = ref<HTMLElement | null>(null)
const examPlan = ref<ExamPlanItem[]>(getCoursePlan().plan)
const examPlanLabel = ref(getCoursePlan().label)
const hideFinished = ref(false)
let unsubscribePlan: (() => void) | undefined
let planClock = 0
const recentCourse = ref<(typeof courses)[number]>()
const resourcesSection = ref<HTMLElement | null>(null)
const resources = shallowRef<typeof import('../features/resources/ResourceShelf.vue').default>()
const resourcesLoading = ref(false)
const resourcesFailed = ref(false)
let resourceObserver: IntersectionObserver | undefined
let introCleanup: (() => void) | undefined
let heroCleanup: (() => void) | undefined
let revealedElements: HTMLElement[] = []

const coursePlanMap = computed(() => {
  const map = new Map<string, ExamPlanItem>()
  for (const item of examPlan.value) map.set(item.courseId, item)
  return map
})

const filteredCourses = computed(() => {
  const keyword = query.value.trim().toLocaleLowerCase('zh-CN')
  const categoryFiltered =
    courseCategory.value === 'all'
      ? universityCourses
      : universityCourses.filter((course) =>
          (courseCategory.value === 'freshman'
            ? NEW_COURSE_CATEGORY.freshman
            : NEW_COURSE_CATEGORY.sophomore
          ).includes(course.id),
        )
  const base = keyword
    ? searchableCourses
        .filter(
          (item) =>
            categoryFiltered.some((c) => c.id === item.course.id) &&
            item.keywords.includes(keyword),
        )
        .map((item) => item.course)
    : categoryFiltered

  if (!examPlan.value.length) return base
  const now = Date.now()
  const rank = (id: string) => {
    const exam = coursePlanMap.value.get(id)
    if (!exam) return { group: 2, time: Infinity }
    return { group: exam.endTime < now ? 1 : 0, time: exam.startTime }
  }
  return [...base].sort((a, b) => {
    const ra = rank(a.id)
    const rb = rank(b.id)
    return ra.group - rb.group || ra.time - rb.time
  })
})

const visibleCourses = computed(() => {
  if (!examPlan.value.length || !hideFinished.value) return filteredCourses.value
  const now = Date.now()
  return filteredCourses.value.filter((c) => {
    const exam = coursePlanMap.value.get(c.id)
    return !exam || exam.endTime >= now
  })
})

function examBadgeFor(courseId: string) {
  const exam = coursePlanMap.value.get(courseId)
  if (!exam) return null
  const now = Date.now()
  const finished = exam.endTime < now
  const dateParts = exam.date.slice(5).split('-')
  return {
    label: `${Number(dateParts[0])}月${Number(dateParts[1])}日 ${exam.start}`,
    finished,
    sub: finished ? '已结束' : '待考',
  }
}

async function loadResources() {
  if (resources.value || resourcesLoading.value) return
  resourceObserver?.disconnect()
  resourcesLoading.value = true
  resourcesFailed.value = false
  try {
    resources.value = (await import('../features/resources/ResourceShelf.vue')).default
    await nextTick()
    observePageReveals()
  } catch {
    resourcesFailed.value = true
  } finally {
    resourcesLoading.value = false
  }
}

function observePageReveals() {
  if (!root.value) return
  unobserveReveals(revealedElements)
  revealedElements = observeReveals(root.value)
}

async function animateHero() {
  if (prefersReducedMotion() || !heroTitle.value) return
  try {
    const [{ gsap }, { SplitText }] = await Promise.all([import('gsap'), import('gsap/SplitText')])
    const title = heroTitle.value
    if (!title) return
    const lines = [...title.querySelectorAll<HTMLElement>('[data-hero-line]')]
    if (!lines.length) return

    const split = new SplitText(lines, {
      type: 'chars',
      charsClass: 'hero-char',
    })
    gsap.set(split.chars, { yPercent: 118, opacity: 0 })
    const timeline = gsap.timeline({ delay: 0.04 })
    timeline.to(split.chars, {
      yPercent: 0,
      opacity: 1,
      duration: 0.86,
      ease: 'power4.out',
      stagger: { each: 0.014, from: 'start' },
    })

    heroCleanup = () => {
      timeline.kill()
      split.revert()
    }
  } catch {
    heroTitle.value?.classList.add('is-motion-fallback')
  }
}

onMounted(() => {
  try {
    const recentId = localStorage.getItem('review_recent_course')
    recentCourse.value = universityCourses.find((course) => course.id === recentId)
  } catch {
    recentCourse.value = undefined
  }
  window.addEventListener('keydown', handleShortcut)
  unsubscribePlan = subscribeCoursePlan((plan, label) => {
    examPlan.value = plan
    examPlanLabel.value = label
    void nextTick(observePageReveals)
  })
  planClock = window.setInterval(() => {
    if (examPlan.value.length) examPlan.value = [...examPlan.value]
  }, 60_000)
  if (!resourcesSection.value) return
  observePageReveals()
  introCleanup = waitForIntroReady(() => {
    void animateHero()
  })
  if ('IntersectionObserver' in window) {
    resourceObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) void loadResources()
      },
      { rootMargin: '240px 0px' },
    )
    resourceObserver.observe(resourcesSection.value)
  } else {
    void loadResources()
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleShortcut)
  unsubscribePlan?.()
  clearInterval(planClock)
  resourceObserver?.disconnect()
  introCleanup?.()
  heroCleanup?.()
  unobserveReveals(revealedElements)
})

watch(filteredCourses, async () => {
  await nextTick()
  observePageReveals()
})

function handleShortcut(event: KeyboardEvent) {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    searchInput.value?.focus()
  }
}

function showResults() {
  resultsHeading.value?.focus({ preventScroll: true })
  resultsHeading.value?.scrollIntoView({ block: 'start' })
}

function clearSearch() {
  query.value = ''
  searchInput.value?.focus()
}

function selectHighSchool() {
  try {
    localStorage.setItem('review_edition', 'high-school')
  } catch {
    return
  }
}
</script>

<template>
  <div ref="root" class="home-shell ember-home">
    <header class="home-header">
      <div class="page-container home-header-inner">
        <RouterLink class="home-brand" to="/" aria-label="期末复习笔记首页">
          期末复习笔记
        </RouterLink>
        <nav class="home-navigation" aria-label="主导航">
          <a href="#courses">大学课程</a>
          <RouterLink to="/classroom-replays">课堂录播笔记</RouterLink>
          <RouterLink to="/high-school" @click="selectHighSchool">高中学习站</RouterLink>
          <a href="#resources" @click="loadResources">复习资料</a>
        </nav>
      </div>
    </header>

    <main id="main-content" tabindex="-1">
      <section class="page-container home-intro ember-hero" aria-labelledby="home-title">
        <div class="home-intro-copy">
          <h1 id="home-title" ref="heroTitle" class="home-title">
            <span class="home-title-line" data-hero-line>把知识复习</span>
            <span class="home-title-line home-title-accent" data-hero-line>得更清楚。</span>
          </h1>
          <p class="home-hero-lead" data-reveal data-reveal-delay="90">
            大学课程笔记、课堂录播、复习资料与江苏高考真题。
          </p>
          <form
            class="home-search ember-command"
            role="search"
            data-reveal
            data-reveal-delay="150"
            @submit.prevent="showResults"
          >
            <Search :size="20" aria-hidden="true" />
            <label class="sr-only" for="course-search">搜索大学课程</label>
            <input
              id="course-search"
              ref="searchInput"
              v-model="query"
              type="search"
              aria-controls="courses"
              placeholder="搜索大学课程，如高数、DSP"
              autocomplete="off"
            />
            <kbd class="home-search-kbd">Ctrl K</kbd>
            <button type="submit">搜索</button>
          </form>
          <RouterLink
            v-if="recentCourse"
            class="home-continue"
            data-reveal
            data-reveal-delay="190"
            :to="`/courses/${recentCourse.id}`"
          >
            <Clock3 class="home-continue-icon" :size="16" stroke-width="1.8" aria-hidden="true" />
            <span class="home-continue-label">继续复习</span>
            <span class="home-continue-course">{{ recentCourse.shortName }}</span>
            <ArrowRight
              class="home-continue-arrow"
              :size="15"
              stroke-width="1.8"
              aria-hidden="true"
            />
          </RouterLink>
          <a v-else class="home-continue" href="#courses" data-reveal data-reveal-delay="190">
            <span class="home-continue-course">浏览大学课程</span>
            <ArrowDown
              class="home-continue-arrow"
              :size="15"
              stroke-width="1.8"
              aria-hidden="true"
            />
          </a>
        </div>

        <nav
          v-edge-glow
          class="study-index ember-index-panel"
          aria-label="复习入口"
          data-reveal
          data-reveal-delay="120"
        >
          <div class="ember-index-head">
            <p class="study-index-title">复习入口</p>
          </div>
          <a class="study-index-entry study-index-university" href="#courses">
            <span>
              <strong>大学期末</strong>
              <small>{{ universityCourses.length }} 门课程 · 笔记、公式与自测</small>
            </span>
            <ArrowDown :size="19" aria-hidden="true" />
          </a>
          <a class="study-index-entry" href="#exams">
            <span>
              <strong>期末考试安排</strong>
              <small>按班级或课程查时间、考场</small>
            </span>
            <ArrowDown :size="19" aria-hidden="true" />
          </a>
          <RouterLink class="study-index-entry" to="/classroom-replays">
            <span>
              <strong>课堂录播</strong>
              <small>逐课知识点 · 回看时间戳</small>
            </span>
            <ArrowUpRight :size="19" aria-hidden="true" />
          </RouterLink>
          <RouterLink
            class="study-index-entry study-index-high-school"
            to="/high-school"
            @click="selectHighSchool"
          >
            <span>
              <strong>高中备考</strong>
              <small>江苏高考真题 · 学科资料与练习</small>
            </span>
            <ArrowUpRight :size="19" aria-hidden="true" />
          </RouterLink>
        </nav>
      </section>

      <ExamQuery />

      <section
        id="courses"
        class="home-section page-container home-courses-section"
        aria-labelledby="courses-title"
      >
        <div class="section-heading ember-section-heading" data-reveal>
          <h2 id="courses-title" ref="resultsHeading" tabindex="-1">大学课程</h2>
          <div class="courses-heading-meta">
            <p role="status">{{ query.trim() ? '找到 ' : '' }}{{ visibleCourses.length }} 门课程</p>
            <div v-if="examPlan.length && !query.trim()" class="exam-sort-bar">
              <span class="exam-sort-badge">{{ examPlanLabel }} · 按考试顺序排列</span>
              <label class="exam-hide-finished">
                <input v-model="hideFinished" type="checkbox" />
                隐藏已考科目
              </label>
            </div>
          </div>
        </div>
        <div class="courses-category-bar" role="group" aria-label="按学习阶段筛选课程">
          <button
            v-for="opt in courseCategoryOptions"
            :key="opt.value"
            type="button"
            :class="{ active: courseCategory === opt.value }"
            :aria-pressed="courseCategory === opt.value"
            @click="courseCategory = opt.value"
          >
            {{ opt.label }}
          </button>
        </div>
        <div v-if="visibleCourses.length" class="home-course-grid ember-course-list">
          <RouterLink
            v-for="course in visibleCourses"
            :key="course.id"
            v-edge-glow
            class="home-course-card ember-course-row"
            :class="{
              'is-exam-finished': examBadgeFor(course.id)?.finished && examPlan.length,
              'is-exam-priority':
                examPlan.length && examBadgeFor(course.id) && !examBadgeFor(course.id)?.finished,
            }"
            :style="{ '--course-accent': course.accent, '--course-soft': course.softAccent }"
            :to="`/courses/${course.id}`"
          >
            <div class="home-course-copy">
              <h3>{{ course.name }}</h3>
              <p>{{ course.description }}</p>
              <ul class="home-course-tags" aria-label="课程内容">
                <li v-for="tag in course.tags" :key="tag">{{ tag }}</li>
              </ul>
            </div>
            <div class="home-course-side">
              <span
                v-if="examBadgeFor(course.id) && examPlan.length"
                class="exam-date-chip"
                :class="{ 'is-done': examBadgeFor(course.id)?.finished }"
              >
                {{ examBadgeFor(course.id)?.label }}
              </span>
              <span class="home-course-arrow"><ArrowUpRight :size="17" aria-hidden="true" /></span>
            </div>
          </RouterLink>
        </div>
        <div v-else class="no-results">
          <h3>没有找到“{{ query.trim() }}”</h3>
          <p>试试课程简称，例如“高数”或“DSP”。</p>
          <button type="button" @click="clearSearch">清除搜索</button>
        </div>
      </section>

      <section
        id="resources"
        ref="resourcesSection"
        class="home-section page-container"
        aria-labelledby="resources-title"
      >
        <div class="section-heading ember-section-heading" data-reveal>
          <h2 id="resources-title">复习资料</h2>
        </div>
        <component :is="resources" v-if="resources" />
        <div v-else class="home-resource-placeholder" :aria-busy="resourcesLoading">
          <p v-if="resourcesFailed" role="status">资料目录加载失败。</p>
          <LoadingIndicator v-else-if="resourcesLoading" label="正在加载资料目录" />
          <p v-else>课程讲义、真题与答案，按课程和文件类型编目。</p>
          <button
            v-if="!resourcesLoading && !resourcesFailed"
            type="button"
            class="load-more"
            @click="loadResources"
          >
            打开资料目录
          </button>
          <button v-if="resourcesFailed" type="button" class="load-more" @click="loadResources">
            重新加载
          </button>
        </div>
      </section>

      <section
        id="method"
        class="home-section page-container home-method-section"
        aria-labelledby="method-title"
      >
        <div class="section-heading ember-section-heading" data-reveal>
          <h2 id="method-title">复习方法</h2>
        </div>
        <ol class="home-method-grid">
          <li data-reveal>
            <BookOpenCheck :size="20" aria-hidden="true" />
            <div>
              <h3>读笔记</h3>
              <p>先过一遍课程目录，再读不熟悉的章节。</p>
            </div>
          </li>
          <li data-reveal data-reveal-delay="70">
            <Target :size="20" aria-hidden="true" />
            <div>
              <h3>做练习</h3>
              <p>读完一章就做几道题，检查能否独立解答。</p>
            </div>
          </li>
          <li data-reveal data-reveal-delay="140">
            <TrendingUp :size="20" aria-hidden="true" />
            <div>
              <h3>回看错题</h3>
              <p>下次复习时，先重做错过的题。</p>
            </div>
          </li>
        </ol>
      </section>
      <div class="page-container home-comments-wrap">
        <CommentSection page-path="/" heading="留言与反馈" />
      </div>
    </main>

    <footer id="about" class="home-footer page-container">
      <strong>期末复习笔记</strong>
      <a href="#method">复习方法</a>
    </footer>
  </div>
</template>
