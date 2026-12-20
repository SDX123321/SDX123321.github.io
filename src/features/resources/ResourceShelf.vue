<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ExternalLink, FileArchive, FileText, Lock, Search } from 'lucide-vue-next'
import { useAuth } from '../../composables/useAuth'
import { FILES as filesRaw } from '../../data/files.js'
import { openProtectedAttachment } from '../../lib/attachmentAccess'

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
async function handleDownload(file: ResourceFile) {
  const opened = await openProtectedAttachment(auth, file.p, {
    fileName: file.n,
    isTextbook: file.t === 'textbook',
  })
  authNotice.value = opened ? '' : `下载《${file.n}》需要先登录账号。`
}
function openLogin() {
  auth.requireLogin('登录后即可下载站内复习资料与历年试卷附件。')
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
      <p class="resource-count" role="status">
        {{ filtered.length }} 份文件<span v-if="!auth.user"> · 下载附件需先登录账号</span>
      </p>
      <button v-if="!auth.user" class="resource-login-btn" type="button" @click="openLogin">
        <Lock :size="14" aria-hidden="true" />
        登录后下载
      </button>
    </div>
    <p v-if="authNotice" class="resource-auth-notice" role="status">{{ authNotice }}</p>
    <div v-if="filtered.length" class="resource-grid">
      <button
        v-for="file in filtered.slice(0, visible)"
        :key="file.p"
        v-edge-glow
        type="button"
        class="resource-card"
        :class="{ 'is-locked': !auth.user }"
        :style="{ '--file-color': file.c }"
        :aria-label="auth.user ? `下载或打开 ${file.n}` : `登录后下载 ${file.n}`"
        @click="handleDownload(file)"
      >
        <span class="resource-file-icon"
          ><FileArchive v-if="/ppt|slide/i.test(file.t)" :size="20" /><FileText v-else :size="20"
        /></span>
        <div>
          <small>{{ file.sn }} · {{ file.tn }}</small
          ><strong>{{ file.n }}</strong
          ><span>{{ file.sz }}<template v-if="!auth.user"> · 需登录</template></span>
        </div>
        <Lock v-if="!auth.user" :size="16" aria-hidden="true" />
        <ExternalLink v-else :size="16" aria-hidden="true" />
      </button>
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
