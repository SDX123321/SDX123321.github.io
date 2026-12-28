<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { CheckCircle2, Eye, EyeOff, UserRound, X } from 'lucide-vue-next'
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
const showPassword = ref(false)
const displayName = ref('')
const currentPassword = ref('')
const newPassword = ref('')
const repeatedPassword = ref('')
const message = ref('')
const notice = ref('')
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
  { id: 'notes', label: '我的批注' },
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

const displayLabel = computed(() => {
  const u = auth.user
  if (!u) return '登录 / 注册'
  return u.displayName || u.username || '账号'
})

function courseLabel(resource: string) {
  const [kind, id] = resource.split('/')
  const courseId = kind === 'replay' ? reviewCourseIds[id as keyof typeof reviewCourseIds] : id
  const title = courses.find((course) => course.id === courseId)?.name
  return title && (kind === 'replay' ? `${title}录播` : title)
}

function close() {
  auth.clearAuthPrompt()
  auth.accountOpen = false
  notice.value = ''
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

interface AuthErrorShape {
  message?: string
  status?: number
}

function explainError(error: unknown): string {
  const raw = (error as AuthErrorShape)?.message ?? ''
  const status = (error as AuthErrorShape)?.status
  const map: Record<string, string> = {
    username_exists: '这个用户名已被使用，可以直接登录或换一个用户名。',
    invalid_credentials: '用户名或密码不正确，请检查后重试。',
    account_restricted: '账号暂时受限，请稍后再试。',
    password_changed: '密码刚刚已更新，请用当前密码重试。',
    invalid_input: '输入格式不正确：用户名需 3–32 位，密码长度符合要求。',
    not_authenticated: '登录状态已过期，请重新登录。',
    too_many_requests: '操作过于频繁，请稍候再试。',
    invalid_api_key: '会话凭证已失效，正在重试，请稍后再点一次。',
    missing_api_key: '正在建立安全连接，请稍后再点一次。',
  }
  if (map[raw]) return map[raw]
  if (status === 429) return '操作过于频繁，请稍候再试。'
  if (status === 401) return '用户名或密码不正确，或登录状态已过期。'
  if (status === 502 || status === 503) return '账号服务暂时不可用，请稍后重试。'
  return '操作未完成，请检查网络后重试。'
}

async function run(action: () => Promise<string | undefined>) {
  if (busy.value) return
  message.value = ''
  busy.value = true
  try {
    const result = await action()
    if (result) message.value = result
  } catch (error) {
    message.value = explainError(error)
  } finally {
    busy.value = false
  }
}

function authenticate() {
  if (!username.value.trim() || !password.value) {
    message.value = '请输入用户名和密码。'
    return
  }
  void run(async () => {
    if (mode.value === 'register' && new TextEncoder().encode(password.value).length > 72) {
      throw new Error('密码过长（最多 72 字节），请缩短后再试。')
    }
    await auth[mode.value](username.value.trim(), password.value)
    password.value = ''
    if (!auth.user) throw new Error('账号服务暂时不可用，请稍后重试。')
    if (auth.mustChangePassword) {
      tab.value = 'settings'
      return '请先修改临时密码。'
    }
    // Smooth auto-close after login so user returns straight to reading
    window.setTimeout(() => close(), 450)
    return '登录成功，正在返回页面…'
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
    if (newPassword.value !== repeatedPassword.value) {
      message.value = '两次填写的新密码不一致。'
      return
    }
    if (
      [...newPassword.value].length < 10 ||
      new TextEncoder().encode(newPassword.value).length > 72
    ) {
      message.value = '新密码需为 10–72 个字符。'
      return
    }
    await auth.changePassword(currentPassword.value, newPassword.value)
    currentPassword.value = newPassword.value = repeatedPassword.value = ''
    return '密码已更新。'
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
  ([open, userId], [wasOpen]) => {
    notesRequest?.abort()
    notesLoading.value = false
    ownEntries.value = []
    notesNext.value = null
    notesError.value = ''
    displayName.value = auth.user?.displayName ?? ''
    if (!open) {
      if (panel.value?.open) panel.value.close()
      auth.clearAuthPrompt()
      password.value = currentPassword.value = newPassword.value = repeatedPassword.value = ''
      message.value = ''
      return
    }
    if (!wasOpen) {
      message.value = ''
      mode.value = auth.accountModeHint || 'login'
      notice.value = ''
      if (auth.mustChangePassword) tab.value = 'settings'
    }
    if (!panel.value?.open) panel.value?.showModal()
    if (userId && tab.value === 'notes') void loadNotes()
    if (!wasOpen && !auth.loading) void auth.refresh()
    if (!userId) void loadProviders()
    void userId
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
  notice.value = oauth === 'ok' && !auth.user ? feedback.failed : feedback[oauth]
})

onBeforeUnmount(() => {
  notesRequest?.abort()
  providerRequest?.abort()
})
</script>

<template>
  <button
    class="account-entry eds-account-entry"
    type="button"
    aria-haspopup="dialog"
    :title="auth.user ? '打开账号中心' : '登录或注册账号（用于同步进度与批注）'"
    @click="auth.accountOpen = true"
  >
    <UserRound :size="15" aria-hidden="true" />
    <span>{{ displayLabel }}</span>
  </button>

  <Teleport to="body">
    <dialog
      ref="panel"
      class="account-panel eds-account-panel"
      aria-labelledby="account-title"
      @close="close"
    >
      <header class="eds-account-head">
        <div>
          <p class="eds-account-eyebrow">{{ auth.user ? '个人账号' : '学习空间' }}</p>
          <h2 id="account-title">
            {{ auth.user ? displayLabel : mode === 'login' ? '欢迎回来' : '创建账号' }}
          </h2>
        </div>
        <button type="button" class="eds-account-close" aria-label="关闭账号中心" @click="close">
          <X :size="18" aria-hidden="true" />
        </button>
      </header>

      <p v-if="!auth.apiAvailable" class="eds-account-banner is-warn">
        账号服务暂时无法连接，本地学习功能不受影响。
      </p>
      <p v-if="!auth.user" class="eds-account-note">
        所有课程笔记、PDF 预览与资料下载均无需登录。账号仅用于同步学习进度、错题与批注。
      </p>

      <template v-if="auth.user">
        <div class="eds-account-tabs" role="tablist" aria-label="账号功能">
          <button
            v-for="item in tabs"
            :key="item.id"
            type="button"
            role="tab"
            :class="{ active: tab === item.id }"
            :aria-selected="tab === item.id"
            @click="tab = item.id"
          >
            {{ item.label }}
          </button>
        </div>

        <div v-if="tab === 'overview'" class="eds-account-section">
          <div v-if="auth.stats" class="eds-account-stats">
            <div v-for="[label, value] in metrics" :key="label" class="eds-account-stat">
              <strong>{{ value }}</strong><span>{{ label }}</span>
            </div>
          </div>
          <div v-if="auth.stats?.recentPaths.length" class="eds-account-recent">
            <strong>最近阅读</strong>
            <ul>
              <li v-for="path in auth.stats.recentPaths" :key="path">{{ path }}</li>
            </ul>
          </div>
          <button
            type="button"
            class="eds-btn eds-btn-secondary"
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

        <div v-else-if="tab === 'notes'" class="eds-account-section account-notes">
          <p v-if="notesError" class="eds-account-banner is-warn">{{ notesError }}</p>
          <button
            v-if="notesError"
            type="button"
            class="eds-btn eds-btn-secondary"
            @click="loadNotes(Boolean(notesNext))"
          >
            重试
          </button>
          <LoadingIndicator v-else-if="notesLoading" label="正在加载我的批注与评论" />
          <p v-else-if="!ownEntries.length" class="eds-account-empty">还没有保存批注或评论。</p>
          <ul v-if="ownEntries.length" class="eds-account-notes-list">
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
            class="eds-btn eds-btn-secondary"
            type="button"
            :disabled="notesLoading"
            @click="loadNotes(true)"
          >
            加载更多
          </button>
        </div>

        <div v-else class="eds-account-section">
          <p v-if="auth.mustChangePassword" class="eds-account-banner is-warn">
            请先修改临时密码，再发布批注或评论。
          </p>
          <form v-else class="eds-account-form" @submit.prevent="saveProfile">
            <label>
              <span>公开昵称</span>
              <input
                v-model="displayName"
                minlength="2"
                maxlength="32"
                autocomplete="nickname"
                placeholder="默认显示用户名"
              />
            </label>
            <div>
              <button class="eds-btn eds-btn-primary" type="submit" :disabled="busy">
                保存昵称
              </button>
            </div>
          </form>
          <form
            v-if="auth.user.hasPassword !== false"
            class="eds-account-form"
            @submit.prevent="savePassword"
          >
            <label>
              <span>当前密码</span>
              <input
                v-model="currentPassword"
                type="password"
                autocomplete="current-password"
                required
              />
            </label>
            <label>
              <span>新密码（10–72 字符）</span>
              <input
                v-model="newPassword"
                type="password"
                autocomplete="new-password"
                minlength="10"
                required
              />
            </label>
            <label>
              <span>确认新密码</span>
              <input
                v-model="repeatedPassword"
                type="password"
                autocomplete="new-password"
                minlength="10"
                required
              />
            </label>
            <div>
              <button class="eds-btn eds-btn-primary" type="submit" :disabled="busy">
                更新密码
              </button>
            </div>
          </form>
          <p v-else class="eds-account-help">此账号通过第三方平台登录，密码由该平台管理。</p>
          <button
            class="eds-btn eds-btn-ghost-danger"
            type="button"
            :disabled="busy"
            @click="
              run(async () => {
                await auth.logout()
                close()
                return '已退出登录。'
              })
            "
          >
            退出登录
          </button>
        </div>
      </template>

      <template v-else>
        <div class="eds-account-tabs is-two" role="tablist" aria-label="登录或注册">
          <button
            type="button"
            role="tab"
            :class="{ active: mode === 'login' }"
            :aria-selected="mode === 'login'"
            @click="
              mode = 'login'
              message = ''
            "
          >
            登录
          </button>
          <button
            type="button"
            role="tab"
            :class="{ active: mode === 'register' }"
            :aria-selected="mode === 'register'"
            @click="
              mode = 'register'
              message = ''
            "
          >
            注册
          </button>
        </div>
        <form class="eds-account-form" @submit.prevent="authenticate">
          <label>
            <span>用户名</span>
            <input
              v-model="username"
              autocomplete="username"
              minlength="3"
              maxlength="32"
              placeholder="3–32 个字符"
              required
            />
          </label>
          <label>
            <span>密码</span>
            <div class="eds-password-field">
              <input
                v-model="password"
                :type="showPassword ? 'text' : 'password'"
                :autocomplete="mode === 'login' ? 'current-password' : 'new-password'"
                minlength="6"
                maxlength="100"
                placeholder="至少 6 个字符"
                required
              />
              <button
                type="button"
                :aria-label="showPassword ? '隐藏密码' : '显示密码'"
                @click="showPassword = !showPassword"
              >
                <EyeOff v-if="showPassword" :size="16" /><Eye v-else :size="16" />
              </button>
            </div>
          </label>
          <button
            class="eds-btn eds-btn-primary is-block"
            type="submit"
            :disabled="busy || auth.loading"
          >
            {{ busy ? '请稍候…' : mode === 'login' ? '登录并继续' : '注册并登录' }}
          </button>
        </form>
        <div v-if="oauthProviders.length" class="eds-account-oauth" aria-label="第三方登录">
          <span>或使用第三方账号</span>
          <div class="eds-account-oauth-row">
            <button
              v-for="provider in oauthProviders"
              :key="provider"
              class="eds-btn eds-btn-secondary"
              type="button"
              :disabled="busy || auth.loading"
              @click="startOAuth(provider)"
            >
              {{ oauthLabels[provider] }} 继续
            </button>
          </div>
        </div>
      </template>

      <Transition name="eds-fade">
        <p
          v-if="message || notice"
          class="eds-account-banner"
          :class="{
            'is-ok':
              message.startsWith('登录成功') ||
              message.startsWith('已') ||
              message.includes('已保存') ||
              message.includes('已更新') ||
              message.includes('已导入'),
            'is-warn': !(
              message.startsWith('登录成功') ||
              message.startsWith('已') ||
              message.includes('已保存') ||
              message.includes('已更新') ||
              message.includes('已导入')
            ),
          }"
          role="status"
        >
          <CheckCircle2
            v-if="
              !(message || notice).startsWith('用户名') &&
              !(message || notice).startsWith('输入') &&
              !(message || notice).startsWith('两次') &&
              !(message || notice).startsWith('新密码') &&
              !(message || notice).startsWith('请先')
            "
            :size="15"
          />
          <span>{{ message || notice }}</span>
        </p>
      </Transition>
    </dialog>
  </Teleport>
</template>
