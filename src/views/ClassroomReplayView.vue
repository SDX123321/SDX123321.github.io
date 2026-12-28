<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ArrowLeft, BookOpen, Download } from 'lucide-vue-next'
import { useRoute } from 'vue-router'
import type { ReplayConcept } from '../data/classroom-replay-content'
import { loadReplayNotesForCourse } from '../data/classroom-replay-content'
import { replayLessonId, reviewCourseIds } from '../data/classroom-replay-links'
import CommunityPanel from '../features/annotation/CommunityPanel.vue'
import { renderLatex } from '../lib/renderLatex'

type LessonTime = { date: string; start: string; end: string }
type TimedItem = { time: string; text: string }
type LessonNote = LessonTime & {
  title: string
  chapter: string | null
  concepts: ReplayConcept[]
  mastery: TimedItem[]
  annotations: (TimedItem & { kind: string })[]
}
type CourseNotes = {
  id: string
  name: string
  total: number
  extracted: number
  transcribed: number
  lessons: LessonNote[]
  pending: (LessonTime & { status: string })[]
}

const COURSE_INDEX = [
  { id: 'graphics', courseId: 'graphics', name: '计算机图形学', total: 24, lessons: 18 },
  { id: 'database', courseId: 'database', name: '数据库应用', total: 20, lessons: 10 },
  {
    id: 'software',
    courseId: 'software-engineering',
    name: '软件工程（双语）',
    total: 36,
    lessons: 28,
  },
  { id: 'image', courseId: 'image', name: '数字图像处理', total: 24, lessons: 20 },
  {
    id: 'machine-learning',
    courseId: 'machine-learning',
    name: '机器学习',
    total: 26,
    lessons: 14,
  },
]
const notes = { semester: '2026–2027 学年第一学期', through: '2026-12-03' }
const route = useRoute()
const lessonContent = ref<HTMLElement | null>(null)
const activeReplay = ref<CourseNotes | null>(null)
const selectedId = computed(() =>
  typeof route.query.course === 'string' && COURSE_INDEX.some((c) => c.id === route.query.course)
    ? route.query.course
    : COURSE_INDEX[0].id,
)
const course = computed<CourseNotes>(
  () =>
    activeReplay.value ??
    ({
      id: selectedId.value,
      name: COURSE_INDEX.find((c) => c.id === selectedId.value)?.name ?? '',
      total: COURSE_INDEX.find((c) => c.id === selectedId.value)?.total ?? 0,
      extracted: 0,
      transcribed: 0,
      lessons: [],
      pending: [],
    } satisfies CourseNotes),
)
const documentPath = computed(
  () => `${import.meta.env.BASE_URL}classroom-replay-notes/${course.value.id}.md`,
)
const reviewCourseId = computed(
  () => reviewCourseIds[course.value.id as keyof typeof reviewCourseIds],
)

watch(
  selectedId,
  async (replayId, _, onCleanup) => {
    let cancelled = false
    onCleanup(() => {
      cancelled = true
    })
    const entry = COURSE_INDEX.find((c) => c.id === replayId) ?? COURSE_INDEX[0]
    const loaded = (await loadReplayNotesForCourse(entry.courseId))?.courses[0] as
      CourseNotes | undefined
    if (!cancelled && loaded) activeReplay.value = loaded
  },
  { immediate: true },
)

watch(
  lessonContent,
  (element) => {
    if (element)
      void renderLatex(element, () => lessonContent.value === element).catch(() => undefined)
  },
  { flush: 'post' },
)
</script>

<template>
  <div class="replay-page">
    <header class="replay-header">
      <RouterLink to="/#courses"><ArrowLeft :size="17" aria-hidden="true" />大学课程</RouterLink>
    </header>
    <main id="main-content" tabindex="-1">
      <div class="replay-intro">
        <h1>课堂录播笔记</h1>
        <p class="replay-meta">{{ notes.semester }} · 整理至 {{ notes.through }}</p>
      </div>
      <div class="replay-layout">
        <nav class="replay-courses" aria-label="选择录播课程">
          <RouterLink
            v-for="entry in COURSE_INDEX"
            :key="entry.id"
            :to="{ name: 'classroom-replays', query: { course: entry.id } }"
            :aria-current="entry.id === course.id ? 'page' : undefined"
            :class="{ 'replay-course-active': entry.id === course.id }"
          >
            <span>{{ entry.name }}</span>
            <small>{{ entry.lessons }} / {{ entry.total }} 节</small>
          </RouterLink>
        </nav>

        <div class="replay-notes">
          <CommunityPanel :resource="`replay/${course.id}`" :source="lessonContent" />
          <section :key="course.id" ref="lessonContent" aria-labelledby="replay-course-title">
            <div class="replay-course-heading">
              <div>
                <h2 id="replay-course-title">{{ course.name }}</h2>
                <p class="replay-meta">
                  已整理 {{ course.lessons.length }} / {{ course.total }} 节 · 已转写
                  {{ course.transcribed }} 节 · 已提取音频 {{ course.extracted }} 节
                </p>
              </div>
              <div class="replay-actions">
                <RouterLink :to="{ name: 'course', params: { courseId: reviewCourseId } }">
                  <BookOpen :size="17" aria-hidden="true" />期末复习与知识点详解
                </RouterLink>
                <a :href="documentPath" download>
                  <Download :size="17" aria-hidden="true" />下载笔记
                </a>
              </div>
            </div>
            <p v-if="!course.lessons.length" class="replay-empty">该课程的逐节笔记待整理。</p>
            <p v-else class="replay-meta">笔记依据语音转写整理。时间戳从单节录播开始计算。</p>
            <details
              v-for="(lesson, index) in course.lessons"
              :id="replayLessonId(lesson)"
              :key="replayLessonId(lesson)"
              class="replay-lesson"
              :open="route.hash ? route.hash === `#${replayLessonId(lesson)}` : index === 0"
            >
              <summary>
                <span class="replay-lesson-title">{{ lesson.title }}</span>
                <span class="replay-meta"
                  >{{ lesson.date }} {{ lesson.start }}–{{ lesson.end }}</span
                >
              </summary>
              <div
                class="replay-lesson-content"
                :class="{ 'replay-lesson-with-concepts': lesson.concepts.length }"
              >
                <div v-if="lesson.concepts.length">
                  <h3>知识点简释</h3>
                  <dl class="replay-concepts">
                    <template v-for="concept in lesson.concepts" :key="concept.name">
                      <dt>
                        <mark class="review-highlight">{{ concept.name }}</mark>
                        <small v-if="concept.english" class="course-replay-term" lang="en">
                          {{ concept.english.term }}
                        </small>
                      </dt>
                      <dd>
                        {{ concept.summary }}
                        <span v-if="concept.english" class="replay-concept-english" lang="en">
                          {{ concept.english.summary }}
                        </span>
                      </dd>
                    </template>
                  </dl>
                  <RouterLink
                    v-if="lesson.chapter"
                    :to="{
                      name: 'course',
                      params: { courseId: reviewCourseId },
                      hash: `#${replayLessonId(lesson)}`,
                    }"
                  >
                    查看本节知识点详解
                  </RouterLink>
                </div>
                <div>
                  <h3>重点掌握</h3>
                  <ul>
                    <li v-for="item in lesson.mastery" :key="`${item.time}-${item.text}`">
                      <time>{{ item.time }}</time><span>{{ item.text }}</span>
                    </li>
                  </ul>
                  <h3>回看标注</h3>
                  <ul v-if="lesson.annotations.length">
                    <li v-for="item in lesson.annotations" :key="`${item.time}-${item.text}`">
                      <time>{{ item.time }}</time>
                      <span>
                        <strong v-if="item.kind === '教师明确强调'"
                          ><mark class="review-highlight">{{ item.kind }}</mark></strong
                        >
                        <strong v-else-if="item.kind === '易错提醒'"
                          ><u class="review-rule">{{ item.kind }}</u></strong
                        >
                        <strong v-else>{{ item.kind }}</strong>
                        · {{ item.text }}
                      </span>
                    </li>
                  </ul>
                  <p v-else class="replay-meta">本节暂无回看标注。</p>
                </div>
              </div>
            </details>
            <details v-if="course.pending.length" class="replay-lesson">
              <summary>录播缺口与整理状态（{{ course.pending.length }} 节）</summary>
              <ul class="replay-pending">
                <li v-for="item in course.pending" :key="`${item.date}-${item.start}`">
                  {{ item.date }} {{ item.start }}–{{ item.end }} · {{ item.status }}
                </li>
              </ul>
            </details>
          </section>
        </div>
      </div>
    </main>
  </div>
</template>

<style scoped>
.replay-page {
  container: replay-page / inline-size;
  max-width: 88rem;
  margin: 0 auto;
  padding: 1rem clamp(1rem, 3vw, 2.5rem) 5rem;
  font-family: var(--eds-ref-font-sans);
  color: var(--eds-sys-on-surface);
}
.replay-header {
  display: flex;
  min-height: 2.2rem;
  align-items: center;
  margin-bottom: 0.8rem;
}
.replay-header a {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  color: var(--eds-sys-on-surface-muted);
  text-decoration: none;
  font-size: 0.82rem;
  font-weight: 600;
}
.replay-header a:hover {
  color: var(--eds-sys-primary-ink);
}
h1 {
  margin: 0;
  font-family: var(--eds-ref-font-sans);
  font-size: clamp(1.7rem, 3vw, 2.4rem);
  font-weight: 750;
  letter-spacing: -0.02em;
  line-height: 1.2;
}
.replay-intro {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.4rem 1rem;
  margin-bottom: 1.5rem;
  padding-bottom: 0;
}
.replay-meta,
.replay-courses small {
  color: var(--eds-sys-on-surface-muted);
  font-size: 0.8rem;
}
.replay-intro .replay-meta {
  margin: 0;
}
.replay-layout {
  display: grid;
  gap: 1.2rem;
}
.replay-notes {
  min-width: 0;
}
.replay-notes :deep(.community-entry) {
  margin-bottom: 0.9rem;
}
.replay-notes :deep(.community-entry button) {
  border: 0 !important;
  border-radius: var(--eds-ref-radius-sm) !important;
  background: var(--eds-sys-surface-sunken) !important;
  box-shadow: none !important;
}
.replay-courses {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 10rem), 1fr));
  align-self: start;
  gap: 0.3rem;
}
.replay-courses a {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.4rem;
  min-height: 38px;
  padding: 0.5rem 0.7rem;
  border: 0;
  border-radius: var(--eds-ref-radius-sm);
  background: transparent;
  color: var(--eds-sys-on-surface-secondary);
  font-size: 0.86rem;
  line-height: 1.35;
  text-decoration: none;
  transition:
    background-color 110ms ease,
    color 110ms ease;
}
.replay-courses a:hover {
  background: var(--eds-comp-toc-item-hover-bg);
}
.replay-courses .replay-course-active {
  background: var(--eds-sys-primary-container);
  color: var(--eds-sys-primary-ink);
  font-weight: 700;
}
.replay-courses .replay-course-active small {
  color: var(--eds-sys-primary-ink);
}
@container replay-page (min-width: 54rem) {
  .replay-layout {
    grid-template-columns: minmax(12rem, 14rem) minmax(0, 1fr);
    gap: 2.2rem;
  }
  .replay-courses {
    position: sticky;
    top: 5rem;
    grid-template-columns: minmax(0, 1fr);
  }
  .replay-notes {
    padding-inline-start: 0;
    border-inline-start: 0;
  }
}
.replay-course-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.4rem 1rem;
  margin-bottom: 0.5rem;
}
.replay-course-heading h2 {
  font-family: var(--eds-ref-font-sans);
  font-size: 1.4rem;
  font-weight: 700;
}
.replay-course-heading h2,
.replay-course-heading p {
  margin: 0;
}
.replay-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  font-size: 0.82rem;
}
.replay-actions a {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.4rem 0.7rem;
  border-radius: var(--eds-ref-radius-sm);
  background: var(--eds-sys-surface-sunken);
  color: var(--eds-sys-on-surface-secondary);
  text-decoration: none;
  font-weight: 600;
}
.replay-actions a:first-child {
  background: var(--eds-sys-primary-container);
  color: var(--eds-sys-primary-ink);
}
.replay-actions a:hover {
  filter: brightness(0.98);
}
.replay-concepts {
  line-height: 1.7;
  font-family: var(--eds-ref-font-sans);
}
.replay-concepts dt {
  font-weight: 700;
  font-size: 0.92rem;
}
.replay-concepts dd {
  margin: 0.15rem 0 0.65rem;
  font-size: 0.88rem;
  color: var(--eds-sys-on-surface-secondary);
}
.replay-concepts .course-replay-term {
  margin-left: 8px;
  font-weight: 400;
}
.replay-concept-english {
  display: block;
  color: var(--eds-sys-on-surface-muted);
  font-size: 0.83rem;
}
.replay-empty,
.replay-lesson {
  margin: 0.3rem 0;
  border: 0;
  border-bottom: 1px solid var(--eds-sys-outline-subtle);
  border-radius: 0;
  background: transparent;
}
.replay-lesson[open],
.replay-lesson:target {
  border-color: var(--eds-sys-outline-subtle);
}
.replay-lesson {
  container: replay-note / inline-size;
}
.replay-lesson summary {
  display: flex !important;
  flex-wrap: wrap !important;
  align-items: baseline !important;
  justify-content: flex-start !important;
  text-align: left !important;
  gap: 0.3rem 0.75rem !important;
  min-height: 44px;
  padding: 0.7rem 0.2rem;
  cursor: pointer;
  list-style: none;
  border-radius: var(--eds-ref-radius-xs);
}
.replay-lesson summary::before {
  order: 0;
  flex: 0 0 auto;
}
.replay-lesson-title {
  order: 1;
  text-align: left !important;
}
.replay-lesson summary .replay-meta {
  order: 2;
}
.replay-lesson summary::-webkit-details-marker {
  display: none;
}
.replay-lesson summary::before {
  content: '▸';
  margin-right: 4px;
  color: var(--eds-sys-primary);
  font-size: 0.85rem;
  transition: transform 120ms ease;
}
.replay-lesson[open] > summary::before {
  transform: rotate(90deg);
}
.replay-lesson[open] > summary {
  border-bottom: 0;
}
.replay-lesson summary:hover {
  color: var(--eds-sys-primary-ink);
}
.replay-pending {
  margin: 0.3rem 0 0.8rem 1.3rem;
  line-height: 1.8;
  font-size: 0.88rem;
}
.replay-lesson-title {
  margin-right: 0.55rem;
  font-weight: 650;
  font-size: 0.95rem;
}
.replay-lesson-content {
  padding: 0.1rem 0.4rem 1.1rem 1.3rem;
}
@container replay-note (min-width: 44rem) {
  .replay-lesson-with-concepts {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr);
    gap: 2rem;
  }
  .replay-lesson-with-concepts > div + div {
    padding-inline-start: 0;
    border-inline-start: 0;
  }
}
.replay-lesson-content h3 {
  margin: 0.6rem 0 0.35rem;
  font-family: var(--eds-ref-font-sans);
  font-size: 0.86rem;
  font-weight: 700;
  color: var(--eds-sys-primary-ink);
}
.replay-lesson-content :deep(mark.review-highlight) {
  background: var(--eds-sys-primary-container);
  color: inherit;
  padding: 0 2px;
  border-radius: 3px;
}
.replay-lesson-content ul {
  display: grid;
  gap: 0.3rem;
  margin-block: 0.35rem;
  padding-left: 0;
  list-style: none;
}
.replay-lesson-content li {
  display: grid;
  grid-template-columns: 4.4rem minmax(0, 1fr);
  gap: 0.5rem;
  font-size: 0.88rem;
  line-height: 1.7;
  overflow-wrap: anywhere;
}
.replay-lesson-content time {
  font-variant-numeric: tabular-nums;
  color: var(--eds-sys-on-surface-muted);
  font-size: 0.8rem;
  padding-top: 2px;
}
.replay-lesson-content a {
  color: var(--eds-sys-primary-ink);
  font-size: 0.84rem;
  font-weight: 600;
}
@media (max-width: 480px) {
  .replay-lesson-title + .replay-meta {
    display: block;
    padding-inline-start: 0;
  }
}
</style>
