<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import {
  AudioLines,
  BookOpen,
  ChevronRight,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Presentation,
  Search,
  X,
} from 'lucide-vue-next'
import { useAuth } from '../../composables/useAuth'
import { FILES as filesRaw } from '../../data/files.js'
import { isAttachmentUrl, openProtectedAttachment } from '../../lib/attachmentAccess'
import UiSelectMenu from '../../components/ui/UiSelectMenu.vue'

interface ResourceFile {
  s: string
  sn: string
  c: string
  n: string
  p: string
  sz: string
  t: string
  tn: string
}

const SUBJECT_GROUPS: { label: string; keys: string[] }[] = [
  {
    label: '专业课与期末',
    keys: [
      'database',
      'software-engineering',
      'data-structures',
      'computer-organization',
      'computer-networks',
      'graphics',
      'os',
      'algorithm',
      'signals',
      'dsp',
      'machine-learning',
      'image',
    ],
  },
  {
    label: '数学、物理与实验',
    keys: ['calculus', 'probability', 'discrete', 'university-physics', 'physics-lab', 'physics2'],
  },
  {
    label: '英语与公共课',
    keys: ['cet6', 'modern-history', 'culture', 'marxism', 'maogai'],
  },
]

const auth = useAuth()
const files = filesRaw as ResourceFile[]
const query = ref('')
const subject = ref('all')
const type = ref('all')
const visible = ref(16)
const authNotice = ref('')
const sidebarFilter = ref('')

const subjectMap = computed(() => {
  const map = new Map<string, { key: string; name: string; count: number }>()
  for (const file of files) {
    const cur = map.get(file.s)
    if (cur) cur.count += 1
    else map.set(file.s, { key: file.s, name: file.sn, count: 1 })
  }
  return map
})

const groupedSidebar = computed(() => {
  const q = sidebarFilter.value.trim().toLocaleLowerCase('zh-CN')
  const assigned = new Set<string>()
  const groups = SUBJECT_GROUPS.map((group) => {
    const items: { key: string; name: string; count: number }[] = []
    for (const key of group.keys) {
      const entry = subjectMap.value.get(key)
      if (!entry) continue
      assigned.add(key)
      if (q && !entry.name.toLocaleLowerCase('zh-CN').includes(q)) continue
      items.push(entry)
    }
    return { label: group.label, items }
  }).filter((group) => group.items.length > 0)

  const other = [...subjectMap.value.values()].filter(
    (item) => !assigned.has(item.key) && (!q || item.name.toLocaleLowerCase('zh-CN').includes(q)),
  )
  if (other.length) groups.push({ label: '其他资料', items: other })
  return groups
})

const subjectOptions = computed(() => [
  { value: 'all', label: '全部学科', meta: `共 ${files.length} 份资料` },
  ...[...subjectMap.value.values()]
    .sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'))
    .map((item) => ({ value: item.key, label: item.name, meta: `${item.count} 份` })),
])

const types = computed(() => {
  const map = new Map<string, number>()
  for (const file of files) map.set(file.t, (map.get(file.t) ?? 0) + 1)
  return map
})

const typeOptions = computed(() => {
  const order = [
    { key: 'all', label: '全部类型' },
    { key: 'exam', label: '历年试卷' },
    { key: 'slides', label: '课件' },
    { key: 'review', label: '复习资料' },
    { key: 'answer', label: '参考答案' },
    { key: 'lab', label: '实验资料' },
    { key: 'audio', label: '听力音频' },
  ]
  return order
    .filter((item) => item.key === 'all' || types.value.has(item.key))
    .map((item) => ({
      value: item.key,
      label: item.label,
      meta: item.key === 'all' ? `${files.length} 份` : `${types.value.get(item.key)} 份`,
    }))
})

const typeTabs = computed(() => typeOptions.value.slice(0, 5))

const filtered = computed(() => {
  const keyword = query.value.trim().toLocaleLowerCase('zh-CN')
  return files.filter(
    (file) =>
      (subject.value === 'all' || file.s === subject.value) &&
      (type.value === 'all' || file.t === type.value) &&
      (!keyword || `${file.n} ${file.sn} ${file.tn}`.toLocaleLowerCase('zh-CN').includes(keyword)),
  )
})

const activeSubjectLabel = computed(() =>
  subject.value === 'all' ? '全部学科' : (subjectMap.value.get(subject.value)?.name ?? '全部学科'),
)

const activeSubjectCourseId = computed(() => {
  if (subject.value === 'all') return ''
  if (subject.value === 'history') return 'modern-history'
  if (subject.value === 'physics2') return 'university-physics'
  return subjectMap.value.has(subject.value) ? subject.value : ''
})

watch(
  () => auth.user?.id,
  (id) => {
    if (id) authNotice.value = ''
  },
)
watch([subject, type, query], () => {
  visible.value = 16
})

onMounted(() => {
  if (subject.value !== 'all' && !subjectMap.value.has(subject.value)) subject.value = 'all'
})

function resetAllFilters() {
  query.value = ''
  subject.value = 'all'
  type.value = 'all'
}

async function handleOpen(file: ResourceFile, download = false) {
  const isPdf = /\.pdf(?:$|[?#])/i.test(file.p)
  await openProtectedAttachment(auth, file.p, {
    fileName: download ? file.n : undefined,
    download: download || !isPdf,
  })
}
</script>

<template>
  <div class="resource-shelf-layout">
    <aside class="resource-subject-sidebar" aria-label="按学科筛选资料">
      <div class="resource-sidebar-head">
        <span>学科分类</span>
        <strong>{{ subjectMap.size }} 科</strong>
      </div>
      <label class="resource-sidebar-filter">
        <Search :size="13" aria-hidden="true" />
        <input
          v-model="sidebarFilter"
          type="search"
          placeholder="筛选学科…"
          aria-label="筛选学科"
        />
      </label>
      <nav class="resource-subject-nav">
        <button
          type="button"
          class="resource-subject-item"
          :class="{ active: subject === 'all' }"
          :aria-pressed="subject === 'all'"
          @click="subject = 'all'"
        >
          <span>全部学科</span>
          <small>{{ files.length }}</small>
        </button>
        <div v-for="group in groupedSidebar" :key="group.label" class="resource-subject-group">
          <p class="resource-subject-group-label">{{ group.label }}</p>
          <button
            v-for="item in group.items"
            :key="item.key"
            type="button"
            class="resource-subject-item"
            :class="{ active: subject === item.key }"
            :aria-pressed="subject === item.key"
            @click="subject = subject === item.key ? 'all' : item.key"
          >
            <span>{{ item.name }}</span>
            <small>{{ item.count }}</small>
          </button>
        </div>
      </nav>
    </aside>

    <div class="resource-shelf-main">
      <div class="resource-toolbar resource-toolbar-refined">
        <div class="resource-search">
          <Search :size="17" aria-hidden="true" />
          <label class="sr-only" for="resource-search">搜索复习资料</label>
          <input
            id="resource-search"
            v-model="query"
            type="search"
            placeholder="搜索文件名、考点或资料类型…"
          />
          <button
            v-if="query"
            type="button"
            class="resource-search-clear"
            aria-label="清空搜索"
            @click="query = ''"
          >
            <X :size="14" />
          </button>
        </div>
        <UiSelectMenu
          v-model="subject"
          :options="subjectOptions"
          label="按学科筛选资料"
          placeholder="全部学科"
        />
        <UiSelectMenu
          v-model="type"
          :options="typeOptions"
          label="按类型筛选资料"
          placeholder="全部类型"
        />
      </div>

      <div class="resource-quick-bar">
        <div class="resource-quick-pills" role="group" aria-label="常用资料类型">
          <button
            v-for="tab in typeTabs"
            :key="tab.value"
            type="button"
            :class="{ active: type === tab.value }"
            :aria-pressed="type === tab.value"
            @click="type = tab.value"
          >
            {{ tab.label }}
          </button>
        </div>
        <p class="resource-count" role="status">
          <strong>{{ activeSubjectLabel }}</strong> · {{ filtered.length }} 份文件 ·
          点击即可浏览或下载
        </p>
      </div>

      <p v-if="authNotice" class="resource-auth-notice" role="status">{{ authNotice }}</p>

      <div v-if="filtered.length" class="resource-list-clean">
        <div
          v-for="file in filtered.slice(0, visible)"
          :key="file.p"
          class="resource-row-clean eds-resource-card"
          :style="{ '--file-color': file.c }"
        >
          <button
            type="button"
            class="resource-open-main"
            :aria-label="'打开 ' + file.n"
            @click="handleOpen(file)"
          >
            <span class="resource-file-icon" aria-hidden="true">
              <AudioLines v-if="file.t === 'audio' || /\.mp3$/i.test(file.n)" :size="18" />
              <Presentation v-else-if="file.t === 'slides' || /ppt/i.test(file.t)" :size="18" />
              <FileSpreadsheet v-else-if="file.t === 'lab'" :size="18" />
              <BookOpen v-else-if="file.t === 'review' || file.t === 'answer'" :size="18" />
              <FileText v-else :size="18" />
            </span>
            <span class="resource-card-copy">
              <strong>{{ file.n }}</strong>
              <small>{{ file.sn }} · {{ file.tn }}</small>
            </span>
          </button>
          <span class="resource-row-meta">{{ file.sz }}</span>
          <span class="resource-row-actions">
            <RouterLink
              v-if="subject !== 'all' && activeSubjectCourseId === file.s"
              class="resource-course-link"
              :to="`/courses/${activeSubjectCourseId}`"
              title="进入该课程笔记页"
            >
              课程笔记
            </RouterLink>
            <button
              type="button"
              class="resource-icon-btn"
              title="在新窗口预览"
              :aria-label="'预览 ' + file.n"
              @click="handleOpen(file)"
            >
              <ExternalLink :size="15" />
            </button>
            <button
              v-if="isAttachmentUrl(file.p)"
              type="button"
              class="resource-icon-btn"
              title="下载文件"
              :aria-label="'下载 ' + file.n"
              @click="handleOpen(file, true)"
            >
              <Download :size="15" />
            </button>
          </span>
        </div>
      </div>

      <div v-else class="no-results resource-empty-clean">
        <FileText :size="26" aria-hidden="true" />
        <h3>没有匹配的资料</h3>
        <p>换一个关键词或学科筛选条件试试。</p>
        <button type="button" class="resource-reset-btn" @click="resetAllFilters">
          清除全部筛选
        </button>
      </div>

      <div class="resource-footer-bar">
        <button
          v-if="visible < filtered.length"
          class="resource-more-btn"
          type="button"
          @click="visible += 16"
        >
          继续加载（还剩 {{ filtered.length - visible }} 份）
          <ChevronRight :size="15" aria-hidden="true" />
        </button>
        <p v-else-if="filtered.length > 16" class="resource-end-note">
          已显示全部 {{ filtered.length }} 份资料
        </p>
      </div>
    </div>
  </div>
</template>

<style>
.resource-shelf-layout {
  display: grid;
  grid-template-columns: 224px minmax(0, 1fr);
  gap: clamp(28px, 4vw, 48px);
  align-items: start;
}

.resource-subject-sidebar {
  position: sticky;
  top: 84px;
  max-height: calc(100vh - 120px);
  overflow-y: auto;
  padding-right: 10px;
  scrollbar-width: thin;
}

.resource-sidebar-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 12px;
  color: var(--color-ink, #171717);
  font-size: 0.86rem;
  font-weight: 650;
}

.resource-sidebar-head strong {
  color: var(--color-muted);
  font-size: 0.75rem;
  font-weight: 500;
}

.resource-sidebar-filter {
  display: flex;
  align-items: center;
  gap: 7px;
  min-height: 36px;
  margin-bottom: 12px;
  padding: 0 10px;
  border-radius: 7px;
  background: color-mix(in srgb, var(--color-paper-sunk, #ede9df) 65%, transparent);
  color: var(--color-muted);
}

.resource-sidebar-filter:focus-within {
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--color-accent) 20%, transparent);
}

.resource-sidebar-filter input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--color-ink);
  font: inherit;
  font-size: 0.8rem;
}

.resource-subject-nav {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.resource-subject-group {
  margin-top: 10px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.resource-subject-group-label {
  margin: 0 0 4px;
  padding: 0 10px;
  color: var(--color-muted);
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.02em;
}

.resource-subject-item {
  width: 100%;
  min-height: 38px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 6px 10px;
  border: 0 !important;
  border-left: 0 !important;
  border-radius: 7px;
  background: transparent !important;
  color: var(--color-ink-2) !important;
  font: inherit;
  font-size: 0.86rem;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
  transition:
    background-color 140ms ease,
    color 140ms ease;
}

.resource-subject-item:hover {
  background: color-mix(in srgb, var(--color-accent) 7%, transparent) !important;
  color: var(--color-ink) !important;
}

.resource-subject-item small {
  flex: none;
  color: var(--color-muted);
  font-size: 0.73rem;
  font-variant-numeric: tabular-nums;
}

html .home-shell .resource-subject-item.active {
  background: color-mix(in srgb, var(--color-accent) 14%, var(--color-paper-2)) !important;
  color: var(--color-accent-strong, #0f5f52) !important;
  font-weight: 700 !important;
}

html .home-shell .resource-subject-item.active small {
  color: inherit;
}

.resource-shelf-main {
  min-width: 0;
}

.resource-toolbar-refined.resource-toolbar {
  display: grid !important;
  grid-template-columns: minmax(0, 1fr) minmax(156px, 188px) minmax(140px, 168px) !important;
  gap: 10px !important;
  align-items: center;
}

.resource-toolbar-refined .resource-search {
  min-height: 42px !important;
  padding: 0 12px !important;
  border: 1px solid var(--color-rule) !important;
  border-radius: 8px !important;
  background: var(--color-paper-2) !important;
  color: var(--color-muted) !important;
}

.resource-toolbar-refined .resource-search:focus-within {
  border-color: var(--color-accent) !important;
}

.resource-toolbar-refined .resource-search input {
  flex: 1;
  min-width: 0;
  min-height: 40px !important;
  border: 0 !important;
  outline: none !important;
  background: transparent !important;
  color: var(--color-ink) !important;
  font: inherit !important;
  font-size: 0.86rem !important;
}

.resource-search-clear {
  width: 26px;
  height: 26px;
  display: grid;
  place-items: center;
  padding: 0;
  border: 0 !important;
  border-radius: 50%;
  background: transparent !important;
  color: var(--color-muted) !important;
  cursor: pointer;
}

.resource-quick-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px 20px;
  margin: 16px 0 14px;
}

.resource-quick-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.resource-quick-pills button {
  min-height: 34px;
  padding: 4px 12px;
  border: 0 !important;
  border-radius: 6px !important;
  background: transparent !important;
  color: var(--color-muted) !important;
  font: inherit !important;
  font-size: 0.82rem !important;
  cursor: pointer;
}

.resource-quick-pills button:hover {
  background: color-mix(in srgb, var(--color-accent) 7%, transparent) !important;
  color: var(--color-ink) !important;
}

.resource-quick-pills button.active {
  background: color-mix(in srgb, var(--color-accent) 13%, var(--color-paper-2)) !important;
  color: var(--color-accent-strong, #0f5f52) !important;
  font-weight: 650 !important;
}

.resource-count {
  margin: 0 !important;
  color: var(--color-muted) !important;
  font-size: 0.8rem !important;
}

.resource-count strong {
  color: var(--color-ink-2);
  font-weight: 600;
}

.resource-list-clean {
  border-top: 1px solid var(--color-ink, #171717) !important;
  display: flex !important;
  flex-direction: column !important;
  gap: 0 !important;
}

.resource-row-clean.eds-resource-card {
  display: grid !important;
  grid-template-columns: minmax(0, 1fr) auto auto !important;
  align-items: center !important;
  gap: 16px !important;
  width: 100% !important;
  min-height: 68px !important;
  padding: 12px 4px !important;
  margin: 0 !important;
  border: 0 !important;
  border-bottom: 1px solid var(--color-rule) !important;
  border-radius: 0 !important;
  background: transparent !important;
  box-shadow: none !important;
}

.resource-open-main {
  display: flex !important;
  align-items: center !important;
  gap: 14px !important;
  min-width: 0 !important;
  width: 100% !important;
  padding: 4px 0 !important;
  margin: 0 !important;
  border: 0 !important;
  border-radius: 6px !important;
  background: transparent !important;
  background-color: transparent !important;
  color: inherit !important;
  font: inherit !important;
  text-align: left !important;
  cursor: pointer !important;
  box-shadow: none !important;
}

.resource-row-clean .resource-file-icon {
  flex: 0 0 38px !important;
  width: 38px !important;
  height: 38px !important;
  display: grid !important;
  place-items: center !important;
  border: 0 !important;
  border-radius: 8px !important;
  background: color-mix(
    in srgb,
    var(--file-color, var(--color-accent)) 10%,
    var(--color-paper-2)
  ) !important;
  color: color-mix(
    in srgb,
    var(--file-color, var(--color-accent)) 78%,
    var(--color-ink)
  ) !important;
}

.resource-card-copy {
  flex: 1;
  min-width: 0;
  display: flex !important;
  flex-direction: column !important;
  align-items: flex-start !important;
  gap: 3px !important;
}

.resource-card-copy strong {
  color: var(--color-ink) !important;
  font: inherit !important;
  font-size: 0.92rem !important;
  font-weight: 600 !important;
  line-height: 1.45 !important;
  text-align: left;
  overflow-wrap: anywhere;
}

.resource-row-clean:hover .resource-card-copy strong {
  color: var(--color-accent-strong, #0f5f52) !important;
  text-decoration: none !important;
}

.resource-card-copy small {
  color: var(--color-muted) !important;
  font-size: 0.76rem !important;
  line-height: 1.4 !important;
}

.resource-row-meta {
  color: var(--color-muted);
  font-size: 0.78rem;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.resource-row-actions {
  display: inline-flex !important;
  align-items: center !important;
  gap: 4px !important;
}

.resource-icon-btn {
  width: 38px;
  height: 38px;
  display: grid;
  place-items: center;
  padding: 0;
  border: 0 !important;
  border-radius: 7px !important;
  background: transparent !important;
  color: var(--color-muted) !important;
  cursor: pointer;
}

.resource-icon-btn:hover {
  background: color-mix(in srgb, var(--color-accent) 10%, transparent) !important;
  color: var(--color-accent-strong, #0f5f52) !important;
}

.resource-course-link {
  min-height: 38px;
  display: inline-flex;
  align-items: center;
  padding: 0 8px;
  color: var(--color-accent-strong, #0f5f52);
  font-size: 0.8rem;
  font-weight: 600;
  text-decoration: none;
  white-space: nowrap;
}

.resource-course-link:hover {
  text-decoration: underline;
}

.resource-empty-clean {
  padding: 32px 0 !important;
  border-top: 1px solid var(--color-ink) !important;
  border-bottom: 1px solid var(--color-rule) !important;
  background: transparent !important;
  text-align: left !important;
  color: var(--color-muted) !important;
}

.resource-empty-clean h3 {
  margin: 10px 0 4px !important;
  font-size: 1rem !important;
}

.resource-reset-btn {
  min-height: 38px;
  margin-top: 8px;
  padding: 0 14px;
  border: 1px solid var(--color-rule) !important;
  border-radius: 7px !important;
  background: var(--color-paper-2) !important;
  color: var(--color-accent-strong) !important;
  font: inherit;
  font-size: 0.82rem;
  font-weight: 600;
  cursor: pointer;
}

.resource-footer-bar {
  display: flex;
  justify-content: center;
  padding-top: 18px;
}

.resource-more-btn {
  min-height: 42px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0 18px;
  border: 1px solid var(--color-rule) !important;
  border-radius: 8px !important;
  background: var(--color-paper-2) !important;
  color: var(--color-ink-2) !important;
  font: inherit !important;
  font-size: 0.85rem !important;
  font-weight: 600 !important;
  cursor: pointer;
}

.resource-more-btn:hover {
  border-color: var(--color-accent) !important;
  color: var(--color-accent-strong) !important;
}

.resource-end-note {
  margin: 0;
  color: var(--color-muted);
  font-size: 0.8rem;
}

@media (max-width: 900px) {
  .resource-shelf-layout {
    grid-template-columns: 1fr;
    gap: 20px;
  }

  .resource-subject-sidebar {
    position: static;
    max-height: none;
    padding-right: 0;
  }

  .resource-subject-nav {
    flex-direction: row;
    flex-wrap: wrap;
    gap: 6px;
  }

  .resource-subject-group {
    display: contents;
  }

  .resource-subject-group-label {
    display: none;
  }

  .resource-subject-item {
    width: auto;
    min-height: 38px;
    border-radius: 7px !important;
  }

  .resource-toolbar-refined.resource-toolbar {
    grid-template-columns: 1fr 1fr !important;
  }

  .resource-toolbar-refined .resource-search {
    grid-column: 1 / -1;
  }
}

@media (max-width: 560px) {
  .resource-toolbar-refined.resource-toolbar {
    grid-template-columns: 1fr !important;
  }

  .resource-toolbar-refined .resource-search {
    grid-column: auto;
  }

  .resource-row-clean.eds-resource-card {
    grid-template-columns: minmax(0, 1fr) auto !important;
    gap: 8px !important;
  }

  .resource-row-meta {
    display: none;
  }
}
</style>
