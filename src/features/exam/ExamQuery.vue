<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, shallowRef, watch } from 'vue'
import { Search } from 'lucide-vue-next'
import { examDetails, findExams } from './schedule'
import { buildCoursePlan, publishCoursePlan } from './coursePlan'
import ExamTimeline from './ExamTimeline.vue'

const classKey = 'exam_class_id'
const input = ref('')
const submitted = ref('')
const classId = ref('')
const choices = ref<string[]>([])
const rows = shallowRef<ReturnType<typeof examDetails>[]>([])
const loading = ref(false)
const error = ref('')
const hidden = ref<string[]>([])
const showPast = ref(false)
const pageSize = 12
const limit = ref(pageSize)
const now = ref(Date.now())
let timer: ReturnType<typeof setInterval> | undefined

const visible = computed(() => rows.value.filter((exam) => !hidden.value.includes(exam.id)))
const past = computed(() => visible.value.filter((exam) => exam.endTime <= now.value))
const upcoming = computed(() => visible.value.filter((exam) => exam.endTime > now.value))
const displayed = computed(() =>
  showPast.value ? [...upcoming.value, ...past.value] : upcoming.value,
)
const pageRows = computed(() =>
  classId.value ? displayed.value : displayed.value.slice(0, limit.value),
)
const simultaneous = computed(() => {
  const starts = new Set<number>()
  const repeated = new Set<number>()
  if (classId.value) {
    for (const exam of rows.value) {
      if (starts.has(exam.startTime)) repeated.add(exam.startTime)
      starts.add(exam.startTime)
    }
  }
  return repeated
})

watch(
  () => rows.value.length > 0 || upcoming.value.length > 0,
  (active) => {
    clearInterval(timer)
    if (active) timer = setInterval(() => (now.value = Date.now()), 1000)
  },
)
onUnmounted(() => clearInterval(timer))

function setHidden(ids: string[]) {
  hidden.value = ids
  try {
    localStorage.setItem(`exam_hidden_${classId.value}`, JSON.stringify(ids))
  } catch {
    return
  }
}

async function search(value: string) {
  const term = value.trim()
  if (!term || loading.value) return
  input.value = term
  loading.value = true
  error.value = ''
  try {
    const schedule = (await import('../../data/exam-schedule.json')).default
    const result = findExams(schedule, term)
    classId.value = result.classId
    submitted.value = classId.value || term
    choices.value = result.choices
    rows.value = result.rows.map(examDetails)
    limit.value = pageSize
    now.value = Date.now()
    hidden.value = []
    if (classId.value) {
      input.value = classId.value
      try {
        localStorage.setItem(classKey, classId.value)
        const saved = JSON.parse(localStorage.getItem(`exam_hidden_${classId.value}`) || '[]')
        if (Array.isArray(saved))
          hidden.value = saved.filter((id) => rows.value.some((exam) => exam.id === id))
      } catch {
        hidden.value = []
      }
    }
    showPast.value = !upcoming.value.length
    const baseLabel = classId.value || term
    publishCoursePlan(
      buildCoursePlan(
        result.rows as { course: string; date: string; start: string; end: string }[],
      ),
      baseLabel,
    )
  } catch {
    error.value = '考试安排加载失败，请检查网络后重试。'
  } finally {
    loading.value = false
  }
}

function clearQuery() {
  input.value = submitted.value = classId.value = error.value = ''
  rows.value = []
  choices.value = []
  hidden.value = []
  publishCoursePlan([], '')
  try {
    localStorage.removeItem(classKey)
  } catch {
    return
  }
}

async function loadPreview() {
  if (submitted.value || rows.value.length) return
  loading.value = true
  try {
    const schedule = (await import('../../data/exam-schedule.json')).default
    const nowMs = Date.now()
    const detailed = schedule.map(examDetails)
    // Show upcoming exams first (up to 8); if all finished, show the most recent 8
    const upcomingItems = detailed.filter((e) => e.endTime > nowMs).slice(0, 8)
    const preview = upcomingItems.length ? upcomingItems : [...detailed].slice(-8).reverse()
    rows.value = preview
    now.value = nowMs
  } finally {
    loading.value = false
    if (rows.value.length && !timer) timer = setInterval(() => (now.value = Date.now()), 1000)
  }
}

onMounted(() => {
  try {
    const saved = localStorage.getItem(classKey)
    if (saved) {
      void search(saved)
      return
    }
  } catch {
    /* fall back to preview */
  }
  void loadPreview()
})
</script>

<template>
  <section id="exams" class="home-section page-container exam-section" aria-labelledby="exam-title">
    <div class="section-heading ember-section-heading">
      <h2 id="exam-title">期末考试安排</h2>
      <p>2026.11 – 2027.01</p>
    </div>
    <div class="exam-toolbar">
      <form class="home-search ember-command" @submit.prevent="search(input)">
        <Search :size="19" aria-hidden="true" />
        <label class="sr-only" for="exam-query">班级、课程名称或课程代码</label>
        <input
          id="exam-query"
          v-model="input"
          type="search"
          autocomplete="off"
          spellcheck="false"
          placeholder="输入班级或课程，如 B241602"
          :disabled="loading"
        />
        <button type="submit" :disabled="loading || !input.trim()">
          {{ loading ? '加载中…' : '查询' }}
        </button>
      </form>
      <span>北京时间 · 班级安排可能包含选修或分考场，请核对个人通知。</span>
    </div>
    <div v-if="error" role="alert">{{ error }}</div>
    <div v-else-if="submitted" class="exam-summary">
      <strong v-if="choices.length" role="status"
        >匹配到 {{ choices.length }} 个班级，请选择或补全班号</strong
      >
      <strong v-else-if="rows.length" role="status"
        >{{ submitted }} · 未结束 {{ upcoming.length }} 场</strong
      >
      <strong v-else role="status">未查到“{{ submitted }}”，请核对班号或课程名。</strong>
      <button v-if="past.length" @click="showPast = !showPast">
        {{ showPast ? '收起' : '查看' }}已结束的 {{ past.length }} 场
      </button>
      <button v-if="hidden.length" @click="setHidden([])">恢复隐藏的 {{ hidden.length }} 场</button>
      <button :disabled="loading" @click="clearQuery">清除查询</button>
    </div>
    <div v-if="choices.length" class="exam-choices">
      <button v-for="name in choices.slice(0, pageSize)" :key="name" @click="search(name)">
        {{ name }}
      </button>
    </div>
    <ExamTimeline
      v-else-if="pageRows.length || !classId"
      :items="pageRows.length ? pageRows : displayed.slice(0, limit)"
      :now="now"
      :class-id="classId"
      :simultaneous="simultaneous"
      :can-hide="Boolean(classId)"
      @hide="(id: string) => setHidden([...hidden, id])"
    />
    <button
      v-if="classId && pageRows.length < displayed.length"
      class="load-more"
      @click="limit += pageSize"
    >
      加载更多考试（还剩 {{ displayed.length - pageRows.length }} 场）
    </button>
  </section>
</template>

<style scoped>
.exam-section {
  scroll-margin-top: 110px;
  font-size: 0.86rem;
  line-height: 1.6;
}
.exam-toolbar,
.exam-summary,
.exam-choices,
.exam-state {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 18px;
}
.exam-toolbar form {
  flex: 1 1 360px;
  margin: 0;
  min-width: 0;
}
.exam-toolbar span,
.exam-list span,
time {
  color: var(--text2);
  font-size: 0.8rem;
}
.exam-summary,
[role='alert'] {
  margin-top: 14px;
}
.exam-summary button,
.exam-choices button,
.exam-state button,
.exam-list a {
  display: inline-flex;
  align-items: center;
  width: fit-content;
  min-height: 34px;
  color: var(--accent-strong);
  background: transparent;
  border: none;
  cursor: pointer;
}
.exam-choices button {
  padding: 4px 10px;
  background: var(--accent-soft);
}
.exam-section button:hover,
.exam-list a:hover {
  text-decoration: underline;
}
.exam-list {
  padding: 0;
  list-style: none;
  font-variant-numeric: tabular-nums;
}
.exam-list li {
  display: grid;
  grid-template-columns: 9rem minmax(0, 1fr) 11rem 14rem;
  padding: 16px 0;
  gap: 12px;
  align-items: start;
  border-top: 1px solid var(--rule);
  overflow-wrap: anywhere;
}
.exam-list li:first-child {
  border-top-color: var(--accent);
}
.exam-list li > div:not(.exam-state) {
  display: grid;
  gap: 3px;
}
.exam-state {
  justify-content: flex-end;
  gap: 4px;
  color: var(--accent-strong);
}
.exam-state button {
  justify-content: center;
  width: 34px;
  color: var(--text3);
}
.exam-state button:hover {
  background: var(--bg3);
}
.finished {
  color: var(--text3);
}
@media (max-width: 960px) {
  .exam-list li {
    grid-template-columns: 9rem minmax(0, 1fr);
  }
  .exam-state {
    justify-content: space-between;
  }
}
@media (max-width: 580px) {
  .exam-list li {
    grid-template-columns: 1fr;
    gap: 6px;
  }
  .exam-list li > div:first-child {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }
}

.exam-section :deep(.exam-toolbar form),
.exam-toolbar form :deep(input) {
  border: 0 !important;
  border-radius: var(--eds-ref-radius-sm) !important;
  box-shadow: none !important;
}
.exam-toolbar form button {
  border-radius: var(--eds-ref-radius-sm) !important;
}

.exam-toolbar form.home-search,
.exam-section form.home-search {
  border: 0 !important;
  background: var(--eds-sys-surface-sunken) !important;
  box-shadow: none !important;
  border-radius: var(--eds-ref-radius-md) !important;
  padding-left: 14px !important;
}
.exam-section form.home-search input {
  background: transparent !important;
  border: 0 !important;
  outline: none !important;
}
.exam-section form.home-search button[type='submit'] {
  background: var(--eds-sys-primary) !important;
  color: #fff !important;
  border: 0 !important;
  border-radius: var(--eds-ref-radius-sm) !important;
  margin: 4px 4px 4px 8px !important;
  min-width: 72px;
}
.exam-section form.home-search:focus-within {
  box-shadow: 0 0 0 3px var(--eds-sys-focus-ring) !important;
}
</style>
