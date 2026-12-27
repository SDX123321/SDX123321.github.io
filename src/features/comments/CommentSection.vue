<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import {
  CornerDownRight,
  Flag,
  Loader2,
  MessageSquareDashed,
  MessageSquareText,
  Pencil,
  Send,
  ShieldCheck,
  ThumbsUp,
  Trash2,
  X,
} from 'lucide-vue-next'
import { ApiError, apiErrorMessage, useAuth } from '../../composables/useAuth'
import '../../styles/comment-section.css'

interface CommentAuthor {
  username: string
  role: string
}

interface CommentNode {
  id: string
  parentId: string | null
  content: string | null
  status: 'visible' | 'hidden' | 'deleted'
  edited: boolean
  createdAt: string
  author: CommentAuthor
  likes: number
  liked: boolean
  replies: CommentNode[]
}

const props = defineProps<{
  /** 评论挂载的页面路径，如 /courses/os */
  pagePath: string
  heading?: string
}>()

const MAX_LENGTH = 2000
const REPORT_REASONS = [
  { value: 'spam', label: '垃圾广告' },
  { value: 'abuse', label: '人身攻击' },
  { value: 'porn', label: '色情低俗' },
  { value: 'politics', label: '违法违规' },
  { value: 'other', label: '其他问题' },
] as const

const auth = useAuth()
const user = computed(() => auth.user as { username: string; role: string } | null)
const openAccountPanel = () => auth.requireLogin('登录后即可参与课程讨论。')

const comments = ref<CommentNode[]>([])
const total = ref(0)
const nextCursor = ref<string | null>(null)
const loading = ref(true)
const loadingMore = ref(false)
const loadError = ref('')

const composeText = ref('')
const replyTo = ref<CommentNode | null>(null)
const submitting = ref(false)
const submitError = ref('')

const editingId = ref<string | null>(null)
const editText = ref('')
const actionBusy = ref<string | null>(null)
const confirmingDeleteId = ref<string | null>(null)
const reportTargetId = ref<string | null>(null)
const reportReason = ref<string>('spam')
const reportDoneId = ref<string | null>(null)

let deleteTimer: number | undefined

const normalizedPath = computed(() => props.pagePath.replace(/\/+$/, '') || '/')
const composeLength = computed(() => composeText.value.trim().length)
const overLimit = computed(() => composeLength.value > MAX_LENGTH)

watch(
  normalizedPath,
  () => {
    void loadComments(true)
  },
  { immediate: true },
)

onBeforeUnmount(() => window.clearTimeout(deleteTimer))

async function request<T>(url: string, init: Parameters<typeof fetch>[1] = {}): Promise<T> {
  const response = await fetch(url, {
    credentials: 'include',
    ...init,
    headers: init.body ? { 'Content-Type': 'application/json' } : undefined,
  })
  const payload = (await response.json().catch(() => ({}))) as { error?: string }
  if (!response.ok) throw new ApiError(response.status, payload.error ?? 'network_error')
  return payload as T
}

async function loadComments(reset: boolean) {
  if (reset) {
    loading.value = true
    nextCursor.value = null
  } else {
    loadingMore.value = true
  }
  loadError.value = ''
  try {
    const cursor = reset ? '' : nextCursor.value
    const query = new URLSearchParams({ path: normalizedPath.value, limit: '20' })
    if (cursor) query.set('cursor', cursor)
    const data = await request<{
      comments: CommentNode[]
      total: number
      nextCursor: string | null
    }>(`/api/comments?${query.toString()}`)
    const list = Array.isArray(data?.comments) ? data.comments : []
    comments.value = reset
      ? list
      : [...(Array.isArray(comments.value) ? comments.value : []), ...list]
    total.value = Number(data?.total) || list.length
    nextCursor.value = data?.nextCursor ?? null
  } catch {
    loadError.value = '评论加载失败，请稍后重试'
  } finally {
    loading.value = false
    loadingMore.value = false
  }
}

function findRoot(node: CommentNode): CommentNode | undefined {
  if (!node.parentId) return undefined
  return comments.value.find((item) => item.id === node.parentId)
}

async function submitComment() {
  if (!user.value) {
    openAccountPanel()
    return
  }
  const content = composeText.value.trim()
  if (!content || overLimit.value || submitting.value) return
  submitting.value = true
  submitError.value = ''
  try {
    const parentId = replyTo.value ? (replyTo.value.parentId ?? replyTo.value.id) : null
    const data = await request<{ comment: CommentNode }>('/api/comments', {
      method: 'POST',
      body: JSON.stringify({ path: normalizedPath.value, content, parentId }),
    })
    if (parentId) {
      findRoot(data.comment)?.replies.push({ ...data.comment, replies: [] })
      replyTo.value = null
    } else {
      comments.value.unshift({ ...data.comment, replies: [] })
      total.value += 1
    }
    composeText.value = ''
  } catch (error) {
    submitError.value = apiErrorMessage(error)
    if (error instanceof ApiError && error.status === 401) openAccountPanel()
  } finally {
    submitting.value = false
  }
}

async function toggleLike(node: CommentNode) {
  if (!user.value) {
    openAccountPanel()
    return
  }
  if (actionBusy.value === node.id) return
  actionBusy.value = node.id
  try {
    const data = await request<{ liked: boolean; likes: number }>(`/api/comments/${node.id}/like`, {
      method: 'POST',
    })
    node.liked = data.liked
    node.likes = data.likes
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) openAccountPanel()
  } finally {
    actionBusy.value = null
  }
}

function startEdit(node: CommentNode) {
  if (!node.content) return
  editingId.value = node.id
  editText.value = node.content
}

async function submitEdit(node: CommentNode) {
  const content = editText.value.trim()
  if (!content || content.length > MAX_LENGTH || actionBusy.value === node.id) return
  actionBusy.value = node.id
  try {
    const data = await request<{ comment: CommentNode }>(`/api/comments/${node.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ content }),
    })
    node.content = data.comment.content
    node.edited = data.comment.edited
    editingId.value = null
  } catch (error) {
    submitError.value = apiErrorMessage(error)
  } finally {
    actionBusy.value = null
  }
}

/** 两步删除：第一次点击进入确认态，3 秒后自动还原 */
function requestDelete(node: CommentNode) {
  if (confirmingDeleteId.value !== node.id) {
    confirmingDeleteId.value = node.id
    window.clearTimeout(deleteTimer)
    deleteTimer = window.setTimeout(() => {
      confirmingDeleteId.value = null
    }, 3000)
    return
  }
  window.clearTimeout(deleteTimer)
  confirmingDeleteId.value = null
  void deleteComment(node)
}

async function deleteComment(node: CommentNode) {
  if (actionBusy.value === node.id) return
  actionBusy.value = node.id
  try {
    const data = await request<{ comment: { id: string; status: string } }>(
      `/api/comments/${node.id}`,
      {
        method: 'DELETE',
      },
    )
    node.status = data.comment.status as CommentNode['status']
    node.content = null
    if (!node.parentId) total.value = Math.max(0, total.value - 1)
  } catch (error) {
    submitError.value = apiErrorMessage(error)
  } finally {
    actionBusy.value = null
  }
}

async function submitReport(node: CommentNode) {
  if (actionBusy.value === node.id) return
  actionBusy.value = node.id
  try {
    await request(`/api/comments/${node.id}/report`, {
      method: 'POST',
      body: JSON.stringify({ reason: reportReason.value }),
    })
    reportTargetId.value = null
    reportDoneId.value = node.id
    window.setTimeout(() => {
      if (reportDoneId.value === node.id) reportDoneId.value = null
    }, 2500)
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) openAccountPanel()
    else submitError.value = apiErrorMessage(error)
  } finally {
    actionBusy.value = null
  }
}

function startReply(node: CommentNode) {
  if (!user.value) {
    openAccountPanel()
    return
  }
  replyTo.value = node
}

function canModerate(node: CommentNode): boolean {
  return Boolean(
    user.value && (user.value.username === node.author.username || user.value.role === 'admin'),
  )
}

function formatTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  if (diff < 60_000) return '刚刚'
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)} 分钟前`
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)} 小时前`
  if (diff < 7 * 86_400_000) return `${Math.floor(diff / 86_400_000)} 天前`
  return new Date(iso).toLocaleDateString('zh-CN')
}

function avatarColor(username: string): string {
  let hash = 0
  for (const ch of username) hash = (hash * 31 + (ch.codePointAt(0) ?? 0)) % 360
  return `hsl(${hash} 52% 46%)`
}
</script>

<template>
  <section class="comment-section" aria-label="评论区">
    <div class="comment-heading">
      <h2><MessageSquareText :size="19" aria-hidden="true" />{{ props.heading ?? '讨论区' }}</h2>
      <span>{{ total }} 条评论</span>
    </div>

    <div v-if="user" class="comment-composer">
      <div v-if="replyTo" class="reply-banner">
        <CornerDownRight :size="15" aria-hidden="true" />
        <span>回复 @{{ replyTo.author.username }}</span>
        <button type="button" aria-label="取消回复" @click="replyTo = null">
          <X :size="14" />
        </button>
      </div>
      <label class="sr-only" for="comment-input">发表评论</label>
      <textarea
        id="comment-input"
        v-model="composeText"
        :placeholder="
          replyTo ? `回复 @${replyTo.author.username}…` : '留下你的问题或笔记，和同学一起讨论…'
        "
        rows="3"
        :maxlength="MAX_LENGTH + 100"
      />
      <div class="composer-footer">
        <span class="char-count" :class="{ over: overLimit }"
          >{{ composeLength }}/{{ MAX_LENGTH }}</span
        >
        <span v-if="submitError" class="form-note error">{{ submitError }}</span>
        <button
          class="comment-send"
          type="button"
          :disabled="submitting || !composeLength || overLimit"
          @click="submitComment"
        >
          <Loader2 v-if="submitting" class="spin" :size="16" aria-hidden="true" />
          <Send v-else :size="15" aria-hidden="true" />
          {{ replyTo ? '发送回复' : '发表评论' }}
        </button>
      </div>
    </div>
    <div v-else class="comment-login-cta">
      <p>登录之后就可以参与讨论了。</p>
      <button class="primary-button" type="button" @click="openAccountPanel">
        登录 / 注册后评论
      </button>
    </div>

    <p v-if="loading" class="comment-status">正在加载评论…</p>
    <p v-else-if="loadError" class="comment-status error">
      {{ loadError }}
      <button type="button" @click="loadComments(true)">重试</button>
    </p>

    <template v-else>
      <ul v-if="comments.length" class="comment-list">
        <li v-for="node in comments" :key="node.id" class="comment-item">
          <template v-if="node.status === 'visible'">
            <span
              class="comment-avatar"
              :style="{ background: avatarColor(node.author.username) }"
              aria-hidden="true"
              >{{ node.author.username.slice(0, 1) }}</span
            >
            <div class="comment-body">
              <div class="comment-meta">
                <strong>{{ node.author.username }}</strong>
                <span v-if="node.author.role === 'admin'" class="role-badge admin">
                  <ShieldCheck :size="12" aria-hidden="true" />管理员
                </span>
                <time>{{ formatTime(node.createdAt) }}</time>
                <span v-if="node.edited" class="edited-tag">已编辑</span>
              </div>

              <p v-if="editingId !== node.id" class="comment-content">{{ node.content }}</p>
              <div v-else class="comment-edit">
                <label class="sr-only" :for="`edit-${node.id}`">编辑评论</label>
                <textarea
                  :id="`edit-${node.id}`"
                  v-model="editText"
                  rows="3"
                  :maxlength="MAX_LENGTH"
                />
                <div class="edit-actions">
                  <button type="button" @click="editingId = null">取消</button>
                  <button
                    type="button"
                    class="confirm"
                    :disabled="actionBusy === node.id || !editText.trim()"
                    @click="submitEdit(node)"
                  >
                    保存
                  </button>
                </div>
              </div>

              <div v-if="reportTargetId === node.id" class="report-row">
                <label class="sr-only" :for="`report-${node.id}`">举报原因</label>
                <select :id="`report-${node.id}`" v-model="reportReason">
                  <option
                    v-for="reason in REPORT_REASONS"
                    :key="reason.value"
                    :value="reason.value"
                  >
                    {{ reason.label }}
                  </option>
                </select>
                <button type="button" @click="reportTargetId = null">取消</button>
                <button
                  type="button"
                  class="confirm"
                  :disabled="actionBusy === node.id"
                  @click="submitReport(node)"
                >
                  提交举报
                </button>
              </div>

              <div class="comment-actions">
                <button
                  type="button"
                  class="action-like"
                  :class="{ active: node.liked }"
                  :aria-pressed="node.liked"
                  :aria-label="node.liked ? '取消点赞' : '点赞'"
                  :disabled="actionBusy === node.id"
                  @click="toggleLike(node)"
                >
                  <ThumbsUp :size="14" aria-hidden="true" />{{ node.likes || '' }}
                </button>
                <button type="button" @click="startReply(node)">
                  <CornerDownRight :size="14" aria-hidden="true" />回复
                </button>
                <button
                  v-if="user && user.username === node.author.username"
                  type="button"
                  @click="startEdit(node)"
                >
                  <Pencil :size="14" aria-hidden="true" />编辑
                </button>
                <button
                  v-if="user && user.username !== node.author.username && user.role !== 'admin'"
                  type="button"
                  @click="reportTargetId = reportTargetId === node.id ? null : node.id"
                >
                  <Flag :size="14" aria-hidden="true" />举报
                </button>
                <span v-if="reportDoneId === node.id" class="report-done"
                  >已收到举报，感谢反馈</span
                >
                <button
                  v-if="canModerate(node)"
                  type="button"
                  class="action-delete"
                  :class="{ confirming: confirmingDeleteId === node.id }"
                  @click="requestDelete(node)"
                >
                  <Trash2 :size="14" aria-hidden="true" />{{
                    confirmingDeleteId === node.id
                      ? '确认删除？'
                      : user?.role === 'admin' && user.username !== node.author.username
                        ? '隐藏'
                        : '删除'
                  }}
                </button>
              </div>

              <ul v-if="node.replies.length" class="reply-list">
                <li v-for="reply in node.replies" :key="reply.id" class="comment-item reply">
                  <template v-if="reply.status === 'visible'">
                    <span
                      class="comment-avatar small"
                      :style="{ background: avatarColor(reply.author.username) }"
                      aria-hidden="true"
                      >{{ reply.author.username.slice(0, 1) }}</span
                    >
                    <div class="comment-body">
                      <div class="comment-meta">
                        <strong>{{ reply.author.username }}</strong>
                        <span v-if="reply.author.role === 'admin'" class="role-badge admin">
                          <ShieldCheck :size="12" aria-hidden="true" />管理员
                        </span>
                        <time>{{ formatTime(reply.createdAt) }}</time>
                        <span v-if="reply.edited" class="edited-tag">已编辑</span>
                      </div>
                      <p v-if="editingId !== reply.id" class="comment-content">
                        {{ reply.content }}
                      </p>
                      <div v-else class="comment-edit">
                        <label class="sr-only" :for="`edit-${reply.id}`">编辑回复</label>
                        <textarea
                          :id="`edit-${reply.id}`"
                          v-model="editText"
                          rows="3"
                          :maxlength="MAX_LENGTH"
                        />
                        <div class="edit-actions">
                          <button type="button" @click="editingId = null">取消</button>
                          <button
                            type="button"
                            class="confirm"
                            :disabled="actionBusy === reply.id || !editText.trim()"
                            @click="submitEdit(reply)"
                          >
                            保存
                          </button>
                        </div>
                      </div>
                      <div class="comment-actions">
                        <button
                          type="button"
                          class="action-like"
                          :class="{ active: reply.liked }"
                          :aria-pressed="reply.liked"
                          :aria-label="reply.liked ? '取消点赞' : '点赞'"
                          :disabled="actionBusy === reply.id"
                          @click="toggleLike(reply)"
                        >
                          <ThumbsUp :size="14" aria-hidden="true" />{{ reply.likes || '' }}
                        </button>
                        <button
                          v-if="user && user.username === reply.author.username"
                          type="button"
                          @click="startEdit(reply)"
                        >
                          <Pencil :size="14" aria-hidden="true" />编辑
                        </button>
                        <span v-if="reportDoneId === reply.id" class="report-done"
                          >已收到举报，感谢反馈</span
                        >
                        <button
                          v-if="canModerate(reply)"
                          type="button"
                          class="action-delete"
                          :class="{ confirming: confirmingDeleteId === reply.id }"
                          @click="requestDelete(reply)"
                        >
                          <Trash2 :size="14" aria-hidden="true" />{{
                            confirmingDeleteId === reply.id
                              ? '确认删除？'
                              : user?.role === 'admin' && user.username !== reply.author.username
                                ? '隐藏'
                                : '删除'
                          }}
                        </button>
                      </div>
                    </div>
                  </template>
                  <p v-else class="comment-tombstone">该回复已删除</p>
                </li>
              </ul>
            </div>
          </template>
          <p v-else class="comment-tombstone">
            {{ node.status === 'hidden' ? '该评论已被管理员隐藏' : '该评论已删除' }}
          </p>
        </li>
      </ul>

      <div v-else class="comment-empty">
        <MessageSquareDashed :size="30" aria-hidden="true" />
        <p>还没有评论，来抢第一个楼层吧。</p>
      </div>

      <button
        v-if="nextCursor"
        class="comment-more"
        type="button"
        :disabled="loadingMore"
        @click="loadComments(false)"
      >
        {{ loadingMore ? '加载中…' : '加载更多评论' }}
      </button>
    </template>
  </section>
</template>
