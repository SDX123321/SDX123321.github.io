<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Download, ExternalLink, FileArchive, FileText, Search } from 'lucide-vue-next'
import { useAuth } from '../../composables/useAuth'
import { FILES as filesRaw } from '../../data/files.js'
import { isAttachmentUrl, openProtectedAttachment } from '../../lib/attachmentAccess'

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
const auth = useAuth()
const files = filesRaw as ResourceFile[]
const query = ref('')
const subject = ref('all')
const type = ref('all')
const visible = ref(12)
const authNotice = ref('')
const subjects = computed(() =>
  [...new Map(files.map((file) => [file.s, file.sn])).entries()].map(([key, name]) => ({
    key,
    name,
  })),
)
const types = computed(() =>
  [...new Map(files.map((file) => [file.t, file.tn])).entries()].map(([key, name]) => ({
    key,
    name,
  })),
)
const filtered = computed(() => {
  const keyword = query.value.trim().toLocaleLowerCase('zh-CN')
  return files.filter(
    (file) =>
      (subject.value === 'all' || file.s === subject.value) &&
      (type.value === 'all' || file.t === type.value) &&
      (!keyword || `${file.n} ${file.sn} ${file.tn}`.toLocaleLowerCase('zh-CN').includes(keyword)),
  )
})
watch(
  () => auth.user?.id,
  (id) => {
    if (id) authNotice.value = ''
  },
)
function resetVisible() {
  visible.value = 12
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
  <div>
    <div class="resource-toolbar">
      <div class="resource-search">
        <Search :size="18" /><label class="sr-only" for="resource-search">搜索复习资料</label
        ><input
          id="resource-search"
          v-model="query"
          type="search"
          placeholder="搜索文件名…"
          @input="resetVisible"
        />
      </div>
      <label
        ><span class="sr-only">选择课程</span
        ><select v-model="subject" @change="resetVisible">
          <option value="all">全部课程</option>
          <option v-for="item in subjects" :key="item.key" :value="item.key">
            {{ item.name }}
          </option>
        </select></label
      >
      <label
        ><span class="sr-only">选择资料类型</span
        ><select v-model="type" @change="resetVisible">
          <option value="all">全部类型</option>
          <option v-for="item in types" :key="item.key" :value="item.key">{{ item.name }}</option>
        </select></label
      >
    </div>
    <div class="resource-status-bar">
      <p class="resource-count" role="status">{{ filtered.length }} 份文件 · 点击即可浏览或下载</p>
    </div>
    <p v-if="authNotice" class="resource-auth-notice" role="status">{{ authNotice }}</p>
    <div v-if="filtered.length" class="resource-grid">
      <div
        v-for="file in filtered.slice(0, visible)"
        :key="file.p"
        class="resource-card eds-resource-card"
        :style="{ '--file-color': file.c }"
      >
        <button
          type="button"
          class="resource-open-main"
          :aria-label="'打开 ' + file.n"
          @click="handleOpen(file)"
        >
          <span class="resource-file-icon"
            ><FileArchive v-if="/ppt|slide/i.test(file.t)" :size="20" /><FileText v-else :size="20"
          /></span>
          <span class="resource-card-copy">
            <small>{{ file.sn }} · {{ file.tn }}</small>
            <strong>{{ file.n }}</strong>
            <span>{{ file.sz }}</span>
          </span>
        </button>
        <span class="resource-card-actions">
          <button
            type="button"
            title="在新窗口预览"
            :aria-label="'预览 ' + file.n"
            @click="handleOpen(file)"
          >
            <ExternalLink :size="16" />
          </button>
          <button
            v-if="isAttachmentUrl(file.p)"
            type="button"
            title="下载文件"
            :aria-label="'下载 ' + file.n"
            @click="handleOpen(file, true)"
          >
            <Download :size="16" />
          </button>
        </span>
      </div>
    </div>
    <div v-else class="no-results">
      <Search :size="28" />
      <h3>没有匹配的资料</h3>
      <p>换一个关键词或筛选条件试试。</p>
    </div>
    <button v-if="visible < filtered.length" class="load-more" type="button" @click="visible += 12">
      继续加载（还剩 {{ filtered.length - visible }} 份）
    </button>
  </div>
</template>
