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
  max-width: 82rem;
  margin: 0 auto;
  padding: 0.9rem clamp(1rem, 3vw, 2.5rem) 5rem;
}
.replay-header {
  display: flex;
  min-height: 2.5rem;
  align-items: center;
  margin-bottom: 0.7rem;
}
.replay-header a,
.replay-course-heading a {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  color: inherit;
  text-decoration: underline;
  text-underline-offset: 0.2em;
}
h1 {
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(1.8rem, 3.4vw, 3rem);
  line-height: 1.15;
}
.replay-intro {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.35rem 1rem;
  margin-bottom: 1rem;
  padding-bottom: 0.75rem;
  border-bottom: 1px solid var(--border);
}
.replay-meta,
.replay-courses small {
  color: var(--text-soft);
  font-size: 0.82rem;
}
.replay-intro .replay-meta {
  margin: 0;
}
.replay-layout {
  display: grid;
  gap: 1rem;
}
.replay-notes {
  min-width: 0;
}
.replay-notes :deep(.community-entry) {
  margin-bottom: 0.8rem;
}
.replay-courses {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 9.5rem), 1fr));
  align-self: start;
  gap: 0.35rem;
}
.replay-courses a {
  display: grid;
  align-content: center;
  gap: 0.08rem;
  min-height: 44px;
  padding: 0.35rem 0.65rem;
  border: 1px solid var(--border);
  border-radius: 0.25rem;
  color: inherit;
  font-size: 0.88rem;
  line-height: 1.3;
  text-decoration: none;
}
.replay-courses a:hover {
  background: var(--surface);
}
.replay-courses .replay-course-active {
  border-color: var(--color-accent);
  background: var(--color-accent-soft);
  color: var(--color-accent-soft-ink);
}
@container replay-page (min-width: 54rem) {
  .replay-layout {
    grid-template-columns: minmax(12rem, 1fr) minmax(0, 3.8fr);
    gap: 1.4rem;
  }
  .replay-courses {
    position: sticky;
    top: 4.5rem;
    grid-template-columns: minmax(0, 1fr);
  }
  .replay-notes {
    padding-inline-start: 1.25rem;
    border-inline-start: 1px solid var(--border);
  }
}
.replay-course-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.35rem 0.9rem;
  margin-bottom: 0.5rem;
}
.replay-course-heading h2,
.replay-course-heading p {
  margin: 0;
}
.replay-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 0.85rem;
  font-size: 0.85rem;
}
.replay-concepts {
  line-height: 1.65;
}
.replay-concepts dt {
  font-weight: 650;
}
.replay-concepts dd {
  margin: 0.15rem 0 0.55rem;
}
.replay-concepts .course-replay-term {
  margin-left: 0;
}
.replay-concept-english {
  display: block;
  color: var(--text-soft);
}
.replay-empty,
.replay-lesson {
  margin: 0.4rem 0;
  border: 1px solid var(--border);
  border-radius: 0.25rem;
  background: var(--surface);
}
.replay-empty {
  padding: 0.8rem 1rem;
}
.replay-lesson[open],
.replay-lesson:target {
  border-color: var(--color-rule-strong);
}
.replay-lesson {
  container: replay-note / inline-size;
}
.replay-lesson summary {
  min-height: 44px;
  padding: 0.62rem 0.8rem;
  cursor: pointer;
}
.replay-lesson[open] > summary {
  border-bottom: 1px solid var(--border);
}
.replay-lesson summary:hover {
  color: var(--color-accent);
}
.replay-pending {
  margin-block: 0.55rem 0.8rem;
  line-height: 1.8;
}
.replay-lesson-title {
  margin-right: 0.55rem;
  font-weight: 650;
}
.replay-lesson-content {
  padding: 0.15rem 0.8rem 0.85rem;
}
@container replay-note (min-width: 41rem) {
  .replay-lesson-with-concepts {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr);
    gap: 1rem;
  }
  .replay-lesson-with-concepts > div + div {
    padding-inline-start: 1rem;
    border-inline-start: 1px solid var(--border);
  }
}
.replay-lesson-content h3 {
  margin: 0.75rem 0 0.25rem;
  font-size: 1rem;
}
.replay-lesson-content ul {
  display: grid;
  gap: 0.25rem;
  margin-block: 0.35rem;
  padding-left: 0;
  list-style: none;
}
.replay-lesson-content li {
  display: grid;
  grid-template-columns: 4.4rem minmax(0, 1fr);
  gap: 0.4rem;
  line-height: 1.65;
  overflow-wrap: anywhere;
}
.replay-lesson-content time {
  font-variant-numeric: tabular-nums;
}
@media (max-width: 480px) {
  .replay-lesson-title + .replay-meta {
    display: block;
    padding-inline-start: 1rem;
  }
}
</style>
