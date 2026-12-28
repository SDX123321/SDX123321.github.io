import { defineStore } from 'pinia'
import { ref } from 'vue'
import { collectLocalProgressSnapshot } from '../features/account/progressSnapshot'

const API_BASE = import.meta.env.VITE_API_BASE_URL || ''

export interface SessionUser {
  id: string
  username: string
  displayName?: string | null
  hasPassword?: boolean
  role: string
  [key: string]: unknown
}

export interface AuthStats {
  totalStudySeconds: number
  chapterDoneCount: number
  wrongCount: number
  practiceDoneCount: number
  masteryItemCount: number
  currentStreakDays: number
  recentPaths: string[]
  [key: string]: unknown
}

export const useAuthStore = defineStore('auth', () => {
  const user = ref<SessionUser | null>(null)
  const stats = ref<AuthStats | null>(null)
  const loading = ref(true)
  const accountOpen = ref(false)
  const authPrompt = ref('')
  const accountModeHint = ref<'login' | 'register'>('login')
  const busy = ref(false)
  const apiAvailable = ref(true)
  const mustChangePassword = ref(false)
  const lastImport = ref<{ imported: boolean; snapshot: unknown } | null>(null)
  let pendingRefresh: Promise<SessionUser | null> | undefined
  let initialization: Promise<SessionUser | null> | undefined
  let sessionVersion = 0

  async function api<T = Record<string, unknown>>(
    path: string,
    options: RequestInit = {},
  ): Promise<T> {
    const headers = new Headers(options.headers as HeadersInit | undefined)
    if (!headers.has('Content-Type') && options.body)
      headers.set('Content-Type', 'application/json')
    const apiKey =
      typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('visitor_api_key') : null
    if (apiKey && !headers.has('X-API-Key')) headers.set('X-API-Key', apiKey)
    const response = await fetch(`${API_BASE.replace(/\/$/, '')}${path}`, {
      credentials: 'include',
      ...options,
      headers,
    })
    const data = (response.status === 204 ? undefined : await response.json().catch(() => null)) as
      Record<string, unknown> | null | undefined
    if (!response.ok) {
      const error = Object.assign(
        new Error((data?.['error'] as string) || `HTTP ${response.status}`),
        {
          status: response.status,
        },
      )
      throw error
    }
    if (data == null && response.status !== 204) throw new Error('invalid_response')
    return data as T
  }

  async function refreshStats(): Promise<AuthStats | null> {
    const version = sessionVersion
    try {
      const data = await api('/api/me/stats')
      if (version !== sessionVersion) return null
      stats.value = data['stats'] as AuthStats
      apiAvailable.value = true
      return stats.value
    } catch (e: unknown) {
      if (version !== sessionVersion) return null
      const err = e as { status?: number }
      if (err.status === 401) stats.value = null
      else apiAvailable.value = false
      return null
    }
  }

  function initialize() {
    initialization ??= refresh()
    return initialization
  }

  function refresh(): Promise<SessionUser | null> {
    pendingRefresh ??= refreshSession().finally(() => {
      pendingRefresh = undefined
    })
    return pendingRefresh
  }

  async function refreshSession(): Promise<SessionUser | null> {
    const version = sessionVersion
    try {
      const data = await api('/api/me')
      if (version !== sessionVersion) return null
      const session = (data['user'] ?? data) as SessionUser
      if (!session.id || !session.username) throw new Error('invalid_response')
      user.value = session
      mustChangePassword.value = Boolean(data['mustChangePassword'])
      apiAvailable.value = true
      await refreshStats()
      return user.value
    } catch (e: unknown) {
      if (version !== sessionVersion) return null
      const err = e as { status?: number }
      if (err.status === 401) clearSession()
      else apiAvailable.value = false
      return null
    } finally {
      loading.value = false
    }
  }

  async function importLocalProgress(): Promise<unknown> {
    const payload = collectLocalProgressSnapshot()
    const version = sessionVersion
    try {
      const data = await api('/api/me/import-local', {
        method: 'POST',
        body: JSON.stringify(payload),
      })
      if (version !== sessionVersion) return null
      stats.value = data['stats'] as AuthStats
      lastImport.value = { imported: Boolean(data['imported']), snapshot: payload.snapshot }
      apiAvailable.value = true
      return data
    } catch (e: unknown) {
      if (version !== sessionVersion) return null
      const err = e as { status?: number }
      apiAvailable.value = err.status === 401 ? apiAvailable.value : false
      return null
    }
  }

  async function authenticate(
    mode: 'login' | 'register',
    username: string,
    password: string,
  ): Promise<SessionUser | null> {
    busy.value = true
    try {
      const data = await api(`/api/auth/${mode}`, {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      })
      const session = data['user'] as SessionUser | undefined
      if (!session?.id || !session.username) throw new Error('invalid_response')
      sessionVersion += 1
      user.value = session
      authPrompt.value = ''
      mustChangePassword.value = Boolean(data['mustChangePassword'])
      apiAvailable.value = true
      await refreshStats()
      return user.value
    } finally {
      busy.value = false
    }
  }

  async function logout(): Promise<void> {
    try {
      await api('/api/auth/logout', { method: 'POST', body: '{}' })
      clearSession()
    } catch (error) {
      if ((error as { message?: string }).message !== 'not_authenticated') {
        apiAvailable.value = false
        return
      }
      clearSession()
    }
  }

  function clearSession() {
    if (user.value) sessionVersion += 1
    user.value = null
    stats.value = null
    mustChangePassword.value = false
    lastImport.value = null
  }

  async function updateProfile(displayName: string) {
    const version = sessionVersion
    const result = await api<{ user: SessionUser }>('/api/me', {
      method: 'PATCH',
      body: JSON.stringify({ displayName }),
    })
    if (version === sessionVersion) user.value = result.user
  }

  async function changePassword(currentPassword: string, newPassword: string) {
    await api('/api/me/password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    })
    mustChangePassword.value = false
  }

  async function syncStudyEvent(event: Record<string, unknown>): Promise<boolean> {
    if (!user.value) return false
    try {
      await api('/api/study/event', { method: 'POST', body: JSON.stringify(event) })
      apiAvailable.value = true
      return true
    } catch (e: unknown) {
      const err = e as { status?: number }
      if (err.status === 401) clearSession()
      else apiAvailable.value = false
      return false
    }
  }

  async function syncGaokaoAttempt(attempt: Record<string, unknown>): Promise<boolean> {
    if (!user.value) return false
    try {
      await api('/api/gaokao/attempts', { method: 'POST', body: JSON.stringify(attempt) })
      apiAvailable.value = true
      return true
    } catch (e: unknown) {
      const err = e as { status?: number }
      if (err.status === 401) clearSession()
      else apiAvailable.value = false
      return false
    }
  }

  async function fetchGaokaoWeaknesses(): Promise<unknown[]> {
    if (!user.value) return []
    try {
      const data = await api('/api/gaokao/weaknesses')
      apiAvailable.value = true
      return (data['weaknesses'] as unknown[]) || []
    } catch (e: unknown) {
      const err = e as { status?: number }
      if (err.status === 401) clearSession()
      else apiAvailable.value = false
      return []
    }
  }

  function requireLogin(reason = '请先登录账号后再下载附件。') {
    authPrompt.value = reason
    accountOpen.value = true
  }

  function clearAuthPrompt() {
    authPrompt.value = ''
  }

  return {
    user,
    stats,
    loading,
    accountOpen,
    authPrompt,
    accountModeHint,
    busy,
    apiAvailable,
    mustChangePassword,
    lastImport,
    login: (u: string, p: string) => authenticate('login', u, p),
    register: (u: string, p: string) => authenticate('register', u, p),
    logout,
    api,
    requireLogin,
    clearAuthPrompt,
    updateProfile,
    changePassword,
    initialize,
    refresh,
    refreshStats,
    importLocalProgress,
    syncStudyEvent,
    syncGaokaoAttempt,
    fetchGaokaoWeaknesses,
  }
})
