<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { UserRound, X } from 'lucide-vue-next'
import { useRoute, useRouter } from 'vue-router'
import LoadingIndicator from '../../components/LoadingIndicator.vue'
import FormulaText from '../../components/FormulaText.vue'
import { useAuth } from '../../composables/useAuth'
import { courses } from '../../data/courses'
import { reviewCourseIds } from '../../data/classroom-replay-links'
import { communityError, entryRoute } from '../annotation/community'
import type { CommunityEntry, CommunityPage } from '../annotation/community'
import { formatStudyTime } from './progressSnapshot'
import './account.css'

const auth = useAuth()
const router = useRouter()
const route = useRoute()
const panel = ref<HTMLDialogElement>()
const mode = ref<'login' | 'register'>('login')
const tab = ref<'overview' | 'notes' | 'settings'>('overview')
const username = ref('')
const password = ref('')
const displayName = ref('')
const currentPassword = ref('')
const newPassword = ref('')
const repeatedPassword = ref('')
const message = ref('')
const busy = ref(false)
const ownEntries = ref<CommunityEntry[]>([])
const notesNext = ref<string | null>(null)
const notesLoading = ref(false)
const notesError = ref('')
let notesRequest: AbortController | undefined
const oauthLabels = { google: 'Google', x: 'X', telegram: 'Telegram' } as const
type OAuthProvider = keyof typeof oauthLabels
const oauthProviders = ref<OAuthProvider[]>([])
let providerRequest: AbortController | undefined

const tabs = [
  { id: 'overview', label: '学习记录' },
  { id: 'notes', label: '我的批注与评论' },
  { id: 'settings', label: '账号设置' },
] as const
const metrics = computed(() => [
  ['累计学习', formatStudyTime(auth.stats?.totalStudySeconds ?? 0)],
  ['章节完成', auth.stats?.chapterDoneCount ?? 0],
  ['错题记录', auth.stats?.wrongCount ?? 0],
  ['练习完成', auth.stats?.practiceDoneCount ?? 0],
  ['掌握记录', auth.stats?.masteryItemCount ?? 0],
  ['连续学习', `${auth.stats?.currentStreakDays ?? 0} 天`],
])

function courseLabel(resource: string) {
  const [kind, id] = resource.split('/')
  const courseId = kind === 'replay' ? reviewCourseIds[id as keyof typeof reviewCourseIds] : id
  const title = courses.find((course) => course.id === courseId)?.name
  return title && (kind === 'replay' ? `${title}录播` : title)
}

function close() {
  auth.clearAuthPrompt()
  auth.accountOpen = false
}

function startOAuth(provider: OAuthProvider) {
  const { pathname, search, hash } = window.location
  const query = new URLSearchParams({ returnTo: `${pathname}${search}${hash}` })
  const base = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')
  window.location.assign(`${base}/api/auth/oauth/${provider}/start?${query}`)
}

async function loadProviders() {
  if (providerRequest || oauthProviders.value.length) return
  const request = new AbortController()
  providerRequest = request
  try {
    const result = await auth.api<{ providers: string[] }>('/api/auth/oauth/providers', {
      signal: request.signal,
    })
    oauthProviders.value = result.providers.filter((provider): provider is OAuthProvider =>
      Object.hasOwn(oauthLabels, provider),
    )
  } catch {
    oauthProviders.value = []
  } finally {
    providerRequest = undefined
  }
}

function explain(error: unknown) {
  const code = (error as Error)?.message
  return (
    {
      username_exists: '这个用户名已被使用。',
      invalid_credentials: '用户名或密码不正确。',
      account_restricted: '账号暂时受限，请稍后再试。',
      password_changed: '密码刚刚已更新，请用当前密码重试。',
      invalid_input: '请检查输入格式。',
      not_authenticated: '登录已过期，请重新登录。',
      too_many_requests: '操作过于频繁，请稍后再试。',
    }[code] ?? '账号服务暂时不可用，请稍后重试。'
  )
}

async function run(action: () => Promise<string>) {
  if (busy.value) return
  message.value = ''
  busy.value = true
  try {
    message.value = await action()
  } catch (error) {
    message.value = explain(error)
  } finally {
    busy.value = false
  }
}

function authenticate() {
  void run(async () => {
    if (mode.value === 'register' && new TextEncoder().encode(password.value).length > 72) {
      return '密码过长，请减少字符后再试。'
    }
    await auth[mode.value](username.value.trim(), password.value)
    password.value = ''
    if (!auth.user) return '账号服务暂时不可用，请稍后重试。'
    tab.value = auth.mustChangePassword ? 'settings' : 'overview'
    return mode.value === 'register' ? '账号已创建。' : '已登录。'
  })
}

function saveProfile() {
  void run(async () => {
    await auth.updateProfile(displayName.value.trim())
    displayName.value = auth.user?.displayName ?? ''
    return '昵称已保存。'
  })
}

function savePassword() {
  void run(async () => {
    if (newPassword.value !== repeatedPassword.value) return '两次填写的新密码不一致。'
    if (
      [...newPassword.value].length < 10 ||
      new TextEncoder().encode(newPassword.value).length > 72
    ) {
      return '新密码至少需要 10 个字符，请缩短过长的密码。'
    }
    await auth.changePassword(currentPassword.value, newPassword.value)
    currentPassword.value = newPassword.value = repeatedPassword.value = ''
    return '密码已更新，其他设备的登录已退出。'
  })
}

async function loadNotes(append = false) {
  notesRequest?.abort()
  const request = new AbortController()
  notesRequest = request
  notesLoading.value = true
  notesError.value = ''
  try {
    const query = new URLSearchParams({ mine: 'true' })
    if (append && notesNext.value) query.set('before', notesNext.value)
    const result = await auth.api<CommunityPage>(`/api/community?${query}`, {
      signal: request.signal,
    })
    if (request.signal.aborted) return
    ownEntries.value = append ? [...ownEntries.value, ...result.entries] : result.entries
    notesNext.value = result.next
  } catch (error) {
    if (!request.signal.aborted) notesError.value = communityError(error)
  } finally {
    if (!request.signal.aborted) notesLoading.value = false
  }
}

watch(
  [() => auth.accountOpen, () => auth.user?.id],
  ([open, user], [wasOpen]) => {
    notesRequest?.abort()
    notesLoading.value = false
    ownEntries.value = []
    notesNext.value = null
    notesError.value = ''
    displayName.value = auth.user?.displayName ?? ''
    if (!open) {
      panel.value?.close()
      auth.clearAuthPrompt()
      password.value = currentPassword.value = newPassword.value = repeatedPassword.value = ''
      return
    }
    if (!wasOpen) {
      message.value = !user && auth.authPrompt ? auth.authPrompt : ''
      if (auth.mustChangePassword) tab.value = 'settings'
    } else if (!user && auth.authPrompt) {
      message.value = auth.authPrompt
    }
    if (!panel.value?.open) panel.value?.showModal()
    if (user && tab.value === 'notes') void loadNotes()
    if (!wasOpen && !auth.loading) void auth.refresh()
    if (!user) void loadProviders()
  },
  { flush: 'post' },
)

watch(tab, (current) => {
  if (current === 'notes') void loadNotes()
})

onMounted(async () => {
  await router.isReady()
  const { oauth, ...query } = route.query
  if (typeof oauth !== 'string') return
  const feedback: Record<string, string> = {
    ok: '已通过第三方账号登录。',
    cancelled: '已取消授权，可以重新登录。',
    expired: '授权已过期，请重新发起登录。',
    restricted: '账号暂时受限，请稍后再试。',
    failed: '第三方登录失败，请重试。',
  }
  if (!Object.hasOwn(feedback, oauth)) return
  await router.replace({ path: route.path, query, hash: route.hash })
  auth.accountOpen = true
  await auth.refresh()
  message.value = oauth === 'ok' && !auth.user ? feedback.failed : feedback[oauth]
})

onBeforeUnmount(() => {
  notesRequest?.abort()
  providerRequest?.abort()
})
</script>

<template>
  <button
    class="account-entry"
    type="button"
    aria-haspopup="dialog"
    @click="auth.accountOpen = true"
  >
    <UserRound :size="17" aria-hidden="true" />
    <span>{{ auth.user ? '账号' : '登录 / 注册' }}</span>
  </button>

  <Teleport to="body">
    <dialog ref="panel" class="account-panel" aria-labelledby="account-title" @close="close">
      <button type="button" class="account-close" aria-label="关闭账号中心" @click="close">
        <X :size="18" aria-hidden="true" />
      </button>
      <header class="account-head">
        <h2 id="account-title">账号中心</h2>
        <p v-if="auth.user">{{ auth.user.displayName || auth.user.username }}</p>
        <p v-if="!auth.apiAvailable">账号服务暂时无法连接。</p>
      </header>

      <template v-if="auth.user">
        <div class="account-tabs account-user-tabs" aria-label="账号功能">
          <button
            v-for="item in tabs"
            :key="item.id"
            type="button"
            :class="{ active: tab === item.id }"
            :aria-pressed="tab === item.id"
            @click="tab = item.id"
          >
            {{ item.label }}
          </button>
        </div>

        <div v-if="tab === 'overview'">
          <div v-if="auth.stats" class="account-grid">
            <div v-for="[label, value] in metrics" :key="label" class="account-stat">
              <strong>{{ value }}</strong><span>{{ label }}</span>
            </div>
          </div>
          <div v-if="auth.stats?.recentPaths.length" class="account-recent">
            <strong>最近阅读</strong>
            <ul>
              <li v-for="path in auth.stats.recentPaths" :key="path">{{ path }}</li>
            </ul>
          </div>
          <button
            type="button"
            class="account-submit"
            :disabled="busy"
            @click="
              run(async () => {
                const result = await auth.importLocalProgress()
                if (!result) throw new Error('import_failed')
                return auth.lastImport?.imported ? '本机学习记录已导入。' : '这份学习记录已经导入。'
              })
            "
          >
            导入本机学习记录
          </button>
        </div>

        <div v-else-if="tab === 'notes'" class="account-notes">
          <p v-if="notesError" role="alert">{{ notesError }}</p>
          <button
            v-if="notesError"
            type="button"
            class="account-submit"
            @click="loadNotes(Boolean(notesNext))"
          >
            重试
          </button>
          <LoadingIndicator v-else-if="notesLoading" label="正在加载我的批注与评论" />
          <p v-else-if="!ownEntries.length">你还没有保存批注或评论。</p>
          <ul v-if="ownEntries.length">
            <li v-for="item in ownEntries" :key="item.id">
              <RouterLink :to="entryRoute(item)" @click="close">
                <small>
                  <template v-if="courseLabel(item.resource)"
                    >{{ courseLabel(item.resource) }} ·
                  </template>
                  {{
                    item.anchor
                      ? item.isPublic
                        ? '公开批注'
                        : '私密批注'
                      : item.parentId
                        ? '回复'
                        : '评论'
                  }}
                </small>
                <FormulaText
                  class="account-note-preview"
                  :text="item.body || item.anchor?.quote || ''"
                />
              </RouterLink>
            </li>
          </ul>
          <button
            v-if="notesNext && !notesError"
            class="account-submit"
            type="button"
            :disabled="notesLoading"
            @click="loadNotes(true)"
          >
            加载更多
          </button>
        </div>

        <template v-else>
          <p v-if="auth.mustChangePassword" role="status">请先修改临时密码，再发布批注或评论。</p>
          <form v-else class="account-form" @submit.prevent="saveProfile">
            <label>
              公开昵称
              <input v-model="displayName" minlength="2" maxlength="32" autocomplete="nickname" />
            </label>
            <p class="account-help">留空时，公开内容会显示你的用户名。</p>
            <button class="account-submit" type="submit" :disabled="busy">保存昵称</button>
          </form>
          <form
            v-if="auth.user.hasPassword !== false"
            class="account-form"
            @submit.prevent="savePassword"
          >
            <label
              >当前密码<input
                v-model="currentPassword"
                type="password"
                autocomplete="current-password"
                required
            /></label>
            <label
              >新密码<input
                v-model="newPassword"
                type="password"
                autocomplete="new-password"
                minlength="10"
                required
            /></label>
            <label
              >确认新密码<input
                v-model="repeatedPassword"
                type="password"
                autocomplete="new-password"
                minlength="10"
                required
            /></label>
            <button class="account-submit" type="submit" :disabled="busy">修改密码</button>
          </form>
          <p v-else class="account-help">此账号通过第三方登录，密码由对应平台管理。</p>
          <button
            class="account-signout"
            type="button"
            :disabled="busy"
            @click="
              run(async () => {
                await auth.logout()
                if (auth.user) throw new Error('logout_failed')
                return '已退出登录。'
              })
            "
          >
            退出登录
          </button>
        </template>
      </template>

      <form v-else class="account-form" @submit.prevent="authenticate">
        <div class="account-tabs">
          <button
            type="button"
            :class="{ active: mode === 'login' }"
            :aria-pressed="mode === 'login'"
            @click="mode = 'login'"
          >
            登录
          </button>
          <button
            type="button"
            :class="{ active: mode === 'register' }"
            :aria-pressed="mode === 'register'"
            @click="mode = 'register'"
          >
            注册
          </button>
        </div>
        <label
          >用户名<input
            v-model="username"
            autocomplete="username"
            minlength="3"
            maxlength="32"
            required
        /></label>
        <label>
          密码
          <input
            v-model="password"
            type="password"
            :autocomplete="mode === 'login' ? 'current-password' : 'new-password'"
            minlength="6"
            maxlength="100"
            required
          />
        </label>
        <button class="account-submit" type="submit" :disabled="busy || auth.loading">
          {{ busy ? '处理中…' : mode === 'login' ? '登录' : '注册并登录' }}
        </button>
      </form>
      <div
        v-if="!auth.user && oauthProviders.length"
        class="account-oauth"
        aria-label="第三方登录或注册"
      >
        <button
          v-for="provider in oauthProviders"
          :key="provider"
          class="account-submit"
          type="button"
          :disabled="busy || auth.loading"
          @click="startOAuth(provider)"
        >
          使用 {{ oauthLabels[provider] }} 继续
        </button>
      </div>
      <p v-if="message" class="account-message" role="status">{{ message }}</p>
    </dialog>
  </Teleport>
</template>
