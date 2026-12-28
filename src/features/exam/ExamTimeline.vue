<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { ArrowUpRight, Clock3, MapPin, Radio, X } from 'lucide-vue-next'
import { countdown } from './schedule'

export interface TimelineExam {
  id: string
  course: string
  courseId?: string
  code: string
  teacher: string
  classes: string[]
  date: string
  weekday: string
  start: string
  end: string
  startTime: number
  endTime: number
  campus: string
  room: string
  uncertainRoom: boolean
}

const props = defineProps<{
  items: TimelineExam[]
  now: number
  classId: string
  simultaneous: Set<number>
  canHide: boolean
}>()

const emit = defineEmits<{ (e: 'hide', id: string): void }>()

const timelineEl = ref<HTMLOListElement | null>(null)
let initialScrolled = false

// Live Beijing time clock string (UTC+8 regardless of client local timezone)
const beijingClock = computed(() => {
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(props.now)
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
  return `${get('month')}-${get('day')} ${get('hour')}:${get('minute')}:${get('second')}`
})

// Insert the "Now" line right before the first exam that has not yet ended.
// Ongoing exams (startTime <= now < endTime) sit immediately below the Now marker.
const nowIndex = computed(() => {
  const idx = sortedItems.value.findIndex((item) => item.startTime > props.now)
  return idx === -1 ? sortedItems.value.length : idx
})

const sortedItems = computed(() => [...props.items].sort((a, b) => a.startTime - b.startTime))

const nextExam = computed(() => sortedItems.value.find((item) => item.startTime > props.now))

type Entry =
  | { type: 'now'; key: string }
  | { type: 'date'; key: string; date: string; weekday: string; label: string }
  | { type: 'exam'; key: string; exam: TimelineExam; seq: number }

const entries = computed<Entry[]>(() => {
  const out: Entry[] = []
  const items = sortedItems.value
  let seq = 0
  let lastDate = ''

  for (let i = 0; i <= items.length; i++) {
    if (i === nowIndex.value) {
      out.push({ type: 'now', key: 'now-marker' })
    }
    const exam = items[i]
    if (!exam) continue
    if (exam.date !== lastDate) {
      lastDate = exam.date
      const [, m, d] = exam.date.split('-')
      out.push({
        type: 'date',
        key: `date-${exam.date}-${i}`,
        date: exam.date,
        weekday: exam.weekday,
        label: `${Number(m)}月${Number(d)}日`,
      })
    }
    out.push({ type: 'exam', key: exam.id, exam, seq: seq++ })
  }
  return out
})

function examProgress(exam: TimelineExam): number {
  if (props.now <= exam.startTime) return 0
  if (props.now >= exam.endTime) return 100
  return ((props.now - exam.startTime) / (exam.endTime - exam.startTime)) * 100
}

watch(nowIndex, async (idx, prev) => {
  if (idx === prev || !initialScrolled) return
  await nextTick()
  const marker = timelineEl.value?.querySelector<HTMLElement>('.exam-timeline-now')
  if (!marker) return
  const rect = marker.getBoundingClientRect()
  if (rect.top < 90 || rect.bottom > window.innerHeight - 40) {
    window.scrollTo({ top: window.scrollY + rect.top - 180, behavior: 'smooth' })
  }
})

onMounted(async () => {
  await nextTick()
  initialScrolled = true
})
</script>

<template>
  <div class="exam-timeline-wrap">
    <div class="exam-timeline-clockbar" aria-live="off">
      <span class="exam-clock-pill">
        <Radio :size="14" aria-hidden="true" class="is-live-dot" />
        <span>北京时间</span>
        <strong>{{ beijingClock }}</strong>
      </span>
      <span v-if="nextExam" class="exam-next-hint">
        下一场：<strong>{{ nextExam.course }}</strong>
        <template v-if="!classId">（{{ nextExam.classes[0] }}）</template>
        · 还有 {{ countdown(nextExam.startTime - now) }}
      </span>
    </div>

    <ol ref="timelineEl" class="exam-timeline" aria-label="考试时间轴">
      <template v-for="entry in entries" :key="entry.key">
        <li v-if="entry.type === 'now'" class="exam-timeline-now" aria-current="date">
          <div class="exam-timeline-now-label">
            <span class="now-dot" aria-hidden="true"></span>
            <strong>现在</strong>
            <span>{{ beijingClock.slice(6) }}</span>
          </div>
          <div class="exam-timeline-now-line" aria-hidden="true"></div>
        </li>

        <li v-else-if="entry.type === 'date'" class="exam-timeline-date">
          <div class="exam-timeline-date-label">
            <strong>{{ entry.label }}</strong>
            <span>{{ entry.weekday }}</span>
          </div>
          <div class="exam-timeline-node is-date" aria-hidden="true"></div>
        </li>

        <li
          v-else
          class="exam-timeline-item"
          :class="{
            'is-past': now >= entry.exam.endTime,
            'is-ongoing': now >= entry.exam.startTime && now < entry.exam.endTime,
            'is-next':
              nowIndex > 0
                ? entry.exam.id === sortedItems[nowIndex]?.id
                : entry.seq === 0 && entry.exam.endTime > now,
          }"
          :style="{ '--tl-delay': Math.min(entry.seq * 55, 440) + 'ms' }"
        >
          <div class="exam-timeline-time">
            <strong>{{ entry.exam.start }}</strong>
            <span>至 {{ entry.exam.end }}</span>
          </div>
          <div class="exam-timeline-node" aria-hidden="true">
            <span></span>
          </div>
          <article class="exam-timeline-card">
            <div class="exam-timeline-card-main">
              <div class="exam-timeline-course-row">
                <h3>{{ entry.exam.course }}</h3>
                <span
                  v-if="now >= entry.exam.startTime && now < entry.exam.endTime"
                  class="exam-state-tag is-ongoing"
                  >进行中</span
                >
                <span v-else-if="now >= entry.exam.endTime" class="exam-state-tag is-done"
                  >已结束</span
                >
                <span v-else class="exam-state-tag"
                  >距开考 {{ countdown(entry.exam.startTime - now) }}</span
                >
              </div>
              <p class="exam-timeline-meta">
                <span>{{ entry.exam.code }} · {{ entry.exam.teacher }}</span>
                <span v-if="!classId">班级：{{ entry.exam.classes.join('、') }}</span>
              </p>
              <div
                v-if="now >= entry.exam.startTime"
                class="exam-timeline-progress"
                aria-hidden="true"
              >
                <div class="exam-timeline-progress-track">
                  <span :style="{ width: examProgress(entry.exam).toFixed(1) + '%' }"></span>
                </div>
                <small v-if="now >= entry.exam.startTime && now < entry.exam.endTime">
                  本场已进行 {{ Math.round(examProgress(entry.exam)) }}%
                </small>
              </div>
            </div>
            <div class="exam-timeline-side">
              <div class="exam-room">
                <MapPin :size="14" aria-hidden="true" />
                <strong>{{ entry.exam.campus }} · {{ entry.exam.room }}</strong>
              </div>
              <p v-if="entry.exam.uncertainRoom" class="exam-warn">原表未列明教室，请确认地点</p>
              <p v-if="simultaneous.has(entry.exam.startTime)" class="exam-warn">
                同一时段有多条安排，请核对
              </p>
              <div class="exam-timeline-actions">
                <RouterLink
                  v-if="entry.exam.courseId"
                  :to="`/courses/${entry.exam.courseId}`"
                  class="exam-note-link"
                >
                  复习笔记 <ArrowUpRight :size="14" aria-hidden="true" />
                </RouterLink>
                <button
                  v-if="canHide"
                  type="button"
                  :aria-label="`隐藏${entry.exam.course} ${entry.exam.room}`"
                  title="隐藏此场"
                  class="exam-hide-btn"
                  @click="emit('hide', entry.exam.id)"
                >
                  <X :size="15" />
                </button>
              </div>
            </div>
          </article>
        </li>
      </template>
    </ol>
    <p v-if="!items.length" class="exam-timeline-empty">
      <Clock3 :size="18" aria-hidden="true" />当前筛选条件下暂无考试安排。
    </p>
  </div>
</template>

<style>
.exam-timeline-wrap {
  margin-top: 18px;
  font-family: var(--eds-ref-font-sans);
  font-variant-numeric: tabular-nums;
}

.exam-timeline-clockbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 20px;
  margin-bottom: 16px;
}

.exam-clock-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  border-radius: var(--eds-ref-radius-full);
  background: var(--eds-sys-primary-container);
  color: var(--eds-sys-primary-ink);
  font-size: 0.8rem;
}

.exam-clock-pill strong {
  font-family: var(--eds-ref-font-mono, monospace);
  font-size: 0.88rem;
  letter-spacing: 0.02em;
}

.exam-next-hint {
  font-size: 0.8rem;
  color: var(--eds-sys-on-surface-muted);
}

.exam-next-hint strong {
  color: var(--eds-sys-on-surface);
}

.is-live-dot {
  animation: eds-dot-pulse 1.8s ease-in-out infinite;
}

.exam-timeline {
  position: relative;
  list-style: none;
  margin: 0;
  padding: 0;
}

/* Vertical spine */
.exam-timeline::before {
  content: '';
  position: absolute;
  top: 8px;
  bottom: 12px;
  left: 112px;
  width: 2px;
  border-radius: 2px;
  background: linear-gradient(to bottom, var(--eds-sys-outline), var(--eds-sys-outline-subtle));
  transform-origin: top;
  animation: eds-spine-draw 650ms cubic-bezier(0.2, 0, 0, 1) both;
}

.exam-timeline > li {
  position: relative;
  display: grid;
  grid-template-columns: 96px 32px minmax(0, 1fr);
  align-items: start;
}

.exam-timeline-now {
  margin: 10px 0 12px;
}

.exam-timeline-now-label {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 5px;
  padding-top: 1px;
  color: var(--eds-sys-primary-ink);
  font-size: 0.76rem;
  line-height: 1.2;
}

.exam-timeline-now-label strong {
  font-size: 0.85rem;
}

.now-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--eds-sys-primary);
  box-shadow: 0 0 0 4px color-mix(in srgb, var(--eds-sys-primary) 18%, transparent);
  animation: eds-dot-pulse 1.6s ease-in-out infinite;
}

.exam-timeline-now-line {
  grid-column: 2 / 4;
  position: relative;
  height: 2px;
  margin-top: 7px;
  margin-left: -7px;
  background: repeating-linear-gradient(
    90deg,
    var(--eds-sys-primary) 0 10px,
    transparent 10px 16px
  );
  background-size: 32px 2px;
  transform-origin: left center;
  animation:
    eds-now-draw 520ms cubic-bezier(0.2, 0, 0, 1) both,
    eds-dash-move 1.4s linear infinite;
}

.exam-timeline-date {
  margin: 14px 0 8px;
}

.exam-timeline-date-label {
  display: flex;
  align-items: baseline;
  justify-content: flex-end;
  gap: 6px;
  padding-top: 3px;
  color: var(--eds-sys-on-surface);
}

.exam-timeline-date-label strong {
  font-size: 0.86rem;
}

.exam-timeline-date-label span {
  font-size: 0.72rem;
  color: var(--eds-sys-on-surface-muted);
}

.exam-timeline-node {
  display: grid;
  place-items: center;
  height: 24px;
}

.exam-timeline-node > span {
  width: 11px;
  height: 11px;
  border-radius: 50%;
  border: 2px solid var(--eds-sys-primary);
  background: var(--eds-sys-surface-elevated);
  z-index: 1;
  transition:
    transform 160ms ease,
    background-color 160ms ease;
}

.exam-timeline-item.is-past .exam-timeline-node > span {
  border-color: var(--eds-sys-outline);
  background: var(--eds-sys-outline);
}

.exam-timeline-item.is-ongoing .exam-timeline-node > span {
  background: var(--eds-sys-primary);
  transform: scale(1.3);
  box-shadow: 0 0 0 5px color-mix(in srgb, var(--eds-sys-primary) 20%, transparent);
}

.exam-timeline-node.is-date {
  height: 26px;
}

.exam-timeline-node.is-date::after {
  content: '';
  width: 7px;
  height: 7px;
  border-radius: 2px;
  background: var(--eds-sys-on-surface-faint);
}

.exam-timeline-item {
  padding: 8px 0;
  animation: eds-timeline-rise 460ms cubic-bezier(0.2, 0, 0, 1) both;
  animation-delay: var(--tl-delay, 0ms);
}

.exam-timeline-time {
  display: grid;
  justify-items: end;
  gap: 2px;
  padding-top: 10px;
  text-align: right;
}

.exam-timeline-time strong {
  font-size: 1rem;
  font-weight: 700;
  color: var(--eds-sys-on-surface);
}

.exam-timeline-time span {
  font-size: 0.74rem;
  color: var(--eds-sys-on-surface-muted);
}

.exam-timeline-card {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 14px 28px;
  padding: 12px 16px;
  border-radius: var(--eds-ref-radius-md);
  background: color-mix(in srgb, var(--eds-sys-surface-sunken) 72%, transparent);
  transition: background-color 160ms ease;
}

.exam-timeline-card:hover {
  background: var(--eds-sys-surface-sunken);
}

.exam-timeline-item.is-ongoing .exam-timeline-card {
  background: var(--eds-sys-primary-container);
}

.exam-timeline-item.is-past {
  opacity: 0.62;
}

.exam-timeline-item.is-next .exam-timeline-node > span {
  background: var(--eds-sys-primary);
}

.exam-timeline-course-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
}

.exam-timeline-course-row h3 {
  margin: 0;
  font-size: 0.98rem;
  font-weight: 700;
  color: var(--eds-sys-on-surface);
}

.exam-state-tag {
  font-size: 0.75rem;
  font-weight: 650;
  color: var(--eds-sys-primary-ink);
}

.exam-state-tag.is-ongoing {
  font-weight: 800;
}

.exam-state-tag.is-done {
  color: var(--eds-sys-on-surface-muted);
  font-weight: 500;
}

.exam-timeline-meta {
  margin: 3px 0 8px;
  font-size: 0.78rem;
  color: var(--eds-sys-on-surface-muted);
  display: flex;
  flex-wrap: wrap;
  gap: 4px 14px;
}

.exam-timeline-progress {
  display: flex;
  align-items: center;
  gap: 10px;
}

.exam-timeline-progress-track {
  width: min(220px, 60%);
  height: 4px;
  border-radius: var(--eds-ref-radius-full);
  background: color-mix(in srgb, var(--eds-sys-outline) 45%, transparent);
  overflow: hidden;
}

.exam-timeline-progress-track > span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--eds-sys-primary);
  transition: width 600ms linear;
}

.exam-timeline-progress small,
.exam-timeline-start-window small {
  font-size: 0.7rem;
  color: var(--eds-sys-on-surface-faint);
}

.exam-timeline-start-window {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 2px 0 0;
  font-size: 0.7rem;
  color: var(--eds-sys-on-surface-faint);
}

.exam-window-bar {
  position: relative;
  width: 120px;
  height: 3px;
  border-radius: 3px;
  background: color-mix(in srgb, var(--eds-sys-primary) 12%, transparent);
}

.exam-window-bar > i {
  position: absolute;
  right: 0;
  top: -3px;
  width: 3px;
  height: 9px;
  border-radius: 2px;
  background: var(--eds-sys-primary);
}

.exam-timeline-side {
  display: grid;
  align-content: start;
  justify-items: end;
  gap: 5px;
  min-width: 180px;
  font-size: 0.8rem;
}

.exam-room {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--eds-sys-on-surface);
}

.exam-warn {
  margin: 0;
  font-size: 0.72rem;
  color: #b45309;
}

.exam-timeline-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 4px;
}

.exam-note-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--eds-sys-primary-ink);
  text-decoration: none;
}

.exam-note-link:hover {
  text-decoration: underline;
}

.exam-hide-btn {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border: 0;
  border-radius: var(--eds-ref-radius-xs);
  background: transparent;
  color: var(--eds-sys-on-surface-faint);
  cursor: pointer;
}

.exam-hide-btn:hover {
  background: var(--eds-sys-outline-subtle);
  color: var(--eds-sys-on-surface);
}

.exam-timeline-empty {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 16px 0 16px 128px;
  color: var(--eds-sys-on-surface-muted);
  font-size: 0.85rem;
}

@keyframes eds-timeline-rise {
  from {
    opacity: 0;
    transform: translateY(14px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes eds-spine-draw {
  from {
    transform: scaleY(0);
  }
  to {
    transform: scaleY(1);
  }
}

@keyframes eds-now-draw {
  from {
    transform: scaleX(0);
  }
  to {
    transform: scaleX(1);
  }
}

@keyframes eds-dash-move {
  from {
    background-position: 0 0;
  }
  to {
    background-position: 32px 0;
  }
}

@keyframes eds-dot-pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.4;
  }
}

@media (max-width: 820px) {
  .exam-timeline::before {
    left: 12px;
  }

  .exam-timeline > li {
    grid-template-columns: 24px minmax(0, 1fr);
  }

  .exam-timeline-now-label,
  .exam-timeline-time {
    display: none;
  }

  .exam-timeline-now-line {
    grid-column: 2;
    margin-left: -6px;
  }

  .exam-timeline-node {
    grid-column: 1;
    grid-row: 1;
    margin-left: -2px;
  }

  .exam-timeline-date-label {
    grid-column: 2;
    justify-content: flex-start;
    padding-left: 10px;
  }

  .exam-timeline-card {
    grid-column: 2;
    grid-template-columns: 1fr;
  }

  .exam-timeline-side {
    justify-items: start;
    min-width: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .exam-timeline,
  .exam-timeline > li,
  .exam-timeline-now-line,
  .is-live-dot,
  .now-dot {
    animation: none !important;
    transform: none !important;
  }
}
</style>
