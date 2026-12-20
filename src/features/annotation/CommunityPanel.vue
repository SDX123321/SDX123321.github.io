<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ChevronsDown, ChevronsUp, MessageSquareText, PencilLine, X } from 'lucide-vue-next'
import { useAuth } from '../../composables/useAuth'
import LoadingIndicator from '../../components/LoadingIndicator.vue'
import FormulaText from '../../components/FormulaText.vue'
import { hasLatex } from '../../lib/renderLatex'
import { loadAnnotations } from './annotationStorage'
import { communityError, entryRoute } from './community'
import type { CommunityEntry, CommunityItem, CommunityPage, TextAnchor } from './community'
import { locateAnchor, readSelection } from './textAnchor'
import './community.css'

const props = defineProps<{ resource: string; source: HTMLElement | null }>()
const auth = useAuth()
const route = useRoute()
const router = useRouter()
const dialog = ref<HTMLDialogElement>()
const dialogTitle = ref<HTMLElement>()
const panelOpen = ref(false)
const expanded = ref(false)
const keyboardInset = ref(0)
const composer = ref<HTMLTextAreaElement>()
const selection = ref<TextAnchor | null>(null)
const entries = ref<CommunityEntry[]>([])
const next = ref<string | null>(null)
const focused = ref<CommunityEntry | null>(null)
const loading = ref(false)
const busy = ref(false)
const readError = ref('')
const notice = ref('')
const shareUrl = ref('')
const draft = ref<{
  anchor: TextAnchor | null
  editId?: string
  parentId?: string
  body: string
  isPublic: boolean
} | null>(null)
const legacyImported = ref(new Set<string>())
const legacy = computed(() => {
  if (!props.resource.startsWith('course/')) return []
  const canonical = `/courses/${props.resource.slice('course/'.length)}`
  const records = new Map<string, { id: string; text: string; note?: string }>()
  for (const path of new Set([route.path, canonical, `${canonical}/`])) {
    const saved: unknown = loadAnnotations(path)
    if (!Array.isArray(saved)) continue
    for (const item of saved) {
      if (
        typeof item?.id === 'string' &&
        /^ann_\d+$/.test(item.id) &&
        typeof item.text === 'string'
      ) {
        records.set(item.id, item)
      }
    }
  }
  return [...records.values()]
})
const linkedId = computed(() => {
  const note = route.query.note
  return typeof note === 'string' && /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(note)
    ? note
    : null
})
let readController: AbortController | undefined
let selectionTimer: ReturnType<typeof setTimeout> | undefined

function showPanel() {
  if (dialog.value && !dialog.value.open) {
    expanded.value = false
    dialog.value.show()
    panelOpen.value = true
    updateViewport()
    dialogTitle.value?.focus({ preventScroll: true })
  }
}

function updateViewport() {
  const viewport = window.visualViewport
  keyboardInset.value = viewport
    ? Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop)
    : 0
}

function clearRead() {
  readController?.abort()
  readError.value = ''
  focused.value = null
  next.value = null
  entries.value = []
  loading.value = false
}

async function loadMore(
  append = false,
  focusId: string | null | undefined = focused.value?.id,
  revealOriginal = false,
) {
  readController?.abort()
  const controller = new AbortController()
  readController = controller
  readError.value = ''
  const cursor = append ? next.value : null
  if (!append) {
    entries.value = []
    next.value = null
    focused.value = null
  }
  loading.value = true
  try {
    if (focusId && !append) {
      const result = await auth.api<CommunityItem>(`/api/community/${focusId}`, {
        signal: controller.signal,
      })
      if (controller.signal.aborted) return
      if (result.entry.resource !== props.resource) {
        throw new Error('entry_not_found')
      }
      focused.value = result.entry
      if (revealOriginal && result.entry.anchor) {
        await nextTick()
        if (controller.signal.aborted) return
        findOriginal(result.entry)
      }
    }
    const parent = focused.value
    if (parent && (!parent.isPublic || parent.parentId)) return
    const query = new URLSearchParams({ resource: props.resource })
    if (cursor) query.set('before', cursor)
    if (parent) query.set('parent', parent.id)
    const result = await auth.api<CommunityPage>(`/api/community?${query}`, {
      signal: controller.signal,
    })
    if (controller.signal.aborted) return
    entries.value = append ? [...entries.value, ...result.entries] : result.entries
    next.value = result.next
  } catch (error) {
    if (!controller.signal.aborted) readError.value = communityError(error)
  } finally {
    if (!controller.signal.aborted) loading.value = false
  }
}

function openDiscussion() {
  showPanel()
  notice.value = ''
  shareUrl.value = ''
  if (!draft.value) void loadMore(false, linkedId.value, Boolean(linkedId.value))
}

function closeDiscussion() {
  panelOpen.value = false
  globalThis.CSS?.highlights?.delete('community-source')
  if (linkedId.value) {
    const query = { ...route.query }
    delete query.note
    void router.replace({ query, hash: route.hash })
  }
}

function showAll() {
  globalThis.CSS?.highlights?.delete('community-source')
  draft.value = null
  shareUrl.value = ''
  notice.value = ''
  focused.value = null
  if (linkedId.value) {
    const query = { ...route.query }
    delete query.note
    void router.replace({ query, hash: route.hash })
  } else {
    void loadMore()
  }
}

function updateSelection() {
  clearTimeout(selectionTimer)
  selectionTimer = setTimeout(() => {
    selection.value =
      props.source && !dialog.value?.open
        ? readSelection(props.source, window.getSelection())
        : null
  }, 120)
}

function openAccount() {
  auth.accountOpen = true
}

function annotateSelection() {
  if (!selection.value) return
  const anchor = props.source && readSelection(props.source, window.getSelection(), true)
  void startEntry(anchor || selection.value)
}

async function startEntry(anchor: TextAnchor | null = null, parentId?: string) {
  showPanel()
  notice.value = ''
  shareUrl.value = ''
  draft.value = { anchor, parentId, body: '', isPublic: !anchor }
  if (anchor) {
    clearRead()
    window.getSelection()?.removeAllRanges()
  }
  if (!auth.user || auth.mustChangePassword) openAccount()
  else {
    await nextTick()
    composer.value?.focus()
  }
}

async function edit(entry: CommunityEntry) {
  notice.value = ''
  shareUrl.value = ''
  draft.value = {
    anchor: entry.anchor,
    editId: entry.id,
    body: entry.body,
    isPublic: entry.isPublic,
  }
  await nextTick()
  composer.value?.focus()
}

function openThread(entry: CommunityEntry) {
  draft.value = null
  notice.value = ''
  shareUrl.value = ''
  void loadMore(false, entry.id, Boolean(entry.anchor))
}

function cancelDraft() {
  const creatingNote = draft.value?.anchor && !draft.value.editId
  draft.value = null
  if (creatingNote) void loadMore(false, linkedId.value)
}

async function save(legacyNote?: { id: string; text: string; note?: string }) {
  if (busy.value) return
  if (!auth.user || auth.mustChangePassword) {
    openAccount()
    return
  }
  const item = legacyNote
    ? { anchor: { quote: legacyNote.text }, body: legacyNote.note ?? '', isPublic: false }
    : draft.value
  if (!item || (!item.anchor && !item.body.trim())) return
  const user = auth.user.id
  const resource = props.resource
  const draftAtSave = draft.value
  busy.value = true
  notice.value = ''
  try {
    const targetId = 'editId' in item ? item.editId : undefined
    const parentId = 'parentId' in item ? item.parentId : undefined
    const result = await auth.api<CommunityItem>(
      targetId ? `/api/community/${targetId}` : '/api/community',
      {
        method: targetId ? 'PATCH' : 'POST',
        body: JSON.stringify({
          body: item.body,
          isPublic: item.isPublic,
          ...(targetId
            ? {}
            : { resource, anchor: item.anchor, parentId, legacyId: legacyNote?.id }),
        }),
      },
    )
    if (auth.user?.id !== user || props.resource !== resource) return
    if (legacyNote) legacyImported.value.add(legacyNote.id)
    if (draft.value === draftAtSave) draft.value = null
    notice.value = legacyNote
      ? '已保存到账号。'
      : item.isPublic
        ? '已公开发布。'
        : '已保存为私密批注。'
    await loadMore(false, parentId ?? result.entry.id)
  } catch (error) {
    if (auth.user?.id === user && props.resource === resource) notice.value = communityError(error)
  } finally {
    busy.value = false
  }
}

async function remove(entry: CommunityEntry) {
  if (busy.value || !window.confirm('删除这条内容？它的回复也会删除。')) return
  const user = auth.user?.id
  const resource = props.resource
  busy.value = true
  notice.value = ''
  try {
    await auth.api(`/api/community/${entry.id}`, { method: 'DELETE' })
    if (auth.user?.id !== user || props.resource !== resource) return
    if (draft.value?.editId === entry.id) draft.value = null
    if (linkedId.value === entry.id) showAll()
    else await loadMore(false, focused.value?.id === entry.id ? null : focused.value?.id)
    notice.value = '已删除。'
  } catch (error) {
    if (auth.user?.id === user && props.resource === resource) notice.value = communityError(error)
  } finally {
    busy.value = false
  }
}

async function share(entry: CommunityEntry) {
  const url = new URL(router.resolve(entryRoute(entry)).href, window.location.origin).href
  shareUrl.value = url
  try {
    await navigator.clipboard.writeText(url)
    notice.value = '共享链接已复制。'
  } catch {
    notice.value = '请选择下方链接并复制。'
  }
}

function findOriginal(entry: CommunityEntry) {
  const range = props.source && entry.anchor && locateAnchor(props.source, entry.anchor)
  if (!range) {
    notice.value = '原文可能已更新，当前页面无法唯一定位这段文字。'
    return
  }
  const element = range.startContainer.parentElement
  for (let parent = element; parent && parent !== props.source; parent = parent.parentElement) {
    if (parent instanceof HTMLDetailsElement) parent.open = true
    else if (parent.matches('.chapter-body, .card-body'))
      parent.parentElement?.classList.add('open')
    else if (parent.matches('.section-body')) parent.parentElement?.classList.remove('collapsed')
    else if (parent.matches('.collapsible-content')) {
      parent.classList.add('show')
      parent.previousElementSibling?.classList.add('open')
    }
  }
  const rect = range.getClientRects()[0]
  const panelTop = dialog.value?.getBoundingClientRect().top ?? 0
  const stacked = window.matchMedia('(max-width: 1023px)').matches
  const articleHeight = stacked && panelTop > 0 ? panelTop : window.innerHeight
  if (rect) {
    const desiredTop = Math.max(80, articleHeight * 0.4)
    window.scrollBy({ top: rect.top - desiredTop, behavior: 'instant' })
  } else element?.scrollIntoView({ block: 'center' })
  if (typeof Highlight !== 'undefined' && CSS.highlights) {
    CSS.highlights.set('community-source', new Highlight(range))
  } else {
    window.getSelection()?.removeAllRanges()
    window.getSelection()?.addRange(range)
    selection.value = null
    clearTimeout(selectionTimer)
  }
}

watch(
  [() => props.resource, linkedId, () => auth.user?.id, () => auth.loading],
  (
    [resource, id, user, initializing],
    [previousResource, previousId, previousUser, wasInitializing],
  ) => {
    if (resource !== previousResource || (previousUser && user !== previousUser)) {
      draft.value = null
      notice.value = ''
      shareUrl.value = ''
      legacyImported.value.clear()
      globalThis.CSS?.highlights?.delete('community-source')
      selection.value = null
    }
    if (initializing) return
    if (id && (wasInitializing || id !== previousId || (user && user !== previousUser))) showPanel()
    if (dialog.value?.open && !draft.value) void loadMore(false, id, Boolean(id))
    else if (resource !== previousResource || user !== previousUser) clearRead()
  },
  { flush: 'post' },
)

onMounted(() => {
  document.addEventListener('selectionchange', updateSelection)
  window.visualViewport?.addEventListener('resize', updateViewport)
  window.visualViewport?.addEventListener('scroll', updateViewport)
  if (linkedId.value && !auth.loading) {
    showPanel()
    void loadMore(false, linkedId.value, true)
  }
})

onBeforeUnmount(() => {
  document.removeEventListener('selectionchange', updateSelection)
  window.visualViewport?.removeEventListener('resize', updateViewport)
  window.visualViewport?.removeEventListener('scroll', updateViewport)
  clearTimeout(selectionTimer)
  readController?.abort()
  globalThis.CSS?.highlights?.delete('community-source')
})
</script>

<template>
  <div class="community-entry">
    <button
      type="button"
      aria-haspopup="dialog"
      aria-controls="community-panel"
      :aria-expanded="panelOpen"
      @click="openDiscussion"
    >
      <MessageSquareText :size="16" aria-hidden="true" />批注与评论
    </button>
    <span v-if="source">选中文字即可批注</span>
  </div>

  <Teleport to="body">
    <button
      v-if="selection"
      class="community-selection"
      type="button"
      @pointerdown.prevent
      @click="annotateSelection"
    >
      <PencilLine :size="16" aria-hidden="true" />批注所选文字
    </button>
    <dialog
      id="community-panel"
      ref="dialog"
      class="community-dialog"
      :class="{ 'community-expanded': expanded }"
      :style="{ '--community-keyboard': `${keyboardInset}px` }"
      aria-labelledby="community-title"
      @close="closeDiscussion"
      @keydown.esc.stop.prevent="dialog?.close()"
    >
      <header class="community-header">
        <h2 id="community-title" ref="dialogTitle" tabindex="-1">批注与评论</h2>
        <div class="community-actions">
          <button
            class="community-expand"
            type="button"
            :aria-label="expanded ? '收起批注面板' : '展开批注面板'"
            :aria-expanded="expanded"
            @click="expanded = !expanded"
          >
            <component :is="expanded ? ChevronsDown : ChevronsUp" :size="19" aria-hidden="true" />
          </button>
          <button type="button" aria-label="关闭批注与评论" @click="dialog?.close()">
            <X :size="19" aria-hidden="true" />
          </button>
        </div>
      </header>
      <div class="community-content">
        <div v-if="!draft" class="community-actions">
          <button v-if="focused || linkedId" type="button" @click="showAll">返回全部</button>
          <button v-else class="community-primary" type="button" @click="startEntry()">
            发表评论
          </button>
          <button v-if="!auth.user" type="button" @click="openAccount">登录 / 注册</button>
        </div>

        <p v-if="notice" role="status">{{ notice }}</p>
        <label v-if="shareUrl" class="community-field">
          共享链接
          <input :value="shareUrl" readonly @focus="($event.target as HTMLInputElement).select()" />
        </label>

        <form v-if="draft" class="community-form" @submit.prevent="save()">
          <h3>
            {{
              draft.editId
                ? '编辑内容'
                : draft.anchor
                  ? '新建批注'
                  : draft.parentId
                    ? '回复'
                    : '发表评论'
            }}
          </h3>
          <blockquote v-if="draft.anchor"><FormulaText :text="draft.anchor.quote" /></blockquote>
          <label class="community-field">
            {{ draft.anchor ? '批注内容（可留空）' : '评论内容' }}
            <textarea
              ref="composer"
              v-model="draft.body"
              :required="!draft.anchor"
              maxlength="2000"
              rows="4"
            />
          </label>
          <p class="community-hint">
            公式可用 <code>$…$</code>（行内）或 <code>$$…$$</code>（独立一行）。
          </p>
          <details v-if="hasLatex(draft.body)" class="community-preview">
            <summary>公式预览</summary>
            <FormulaText :text="draft.body" />
          </details>
          <label v-if="draft.anchor" class="community-checkbox">
            <input v-model="draft.isPublic" type="checkbox" />公开批注，允许其他读者查看并回复
          </label>
          <p v-if="draft.isPublic" class="community-hint">
            公开内容会显示{{ auth.user?.displayName ? '你的昵称' : '你的用户名' }}。
          </p>
          <div class="community-actions">
            <button type="button" :disabled="busy" @click="cancelDraft">取消</button>
            <button
              v-if="auth.user && !auth.mustChangePassword"
              class="community-primary"
              type="submit"
              :disabled="busy"
            >
              {{ busy ? '保存中…' : draft.isPublic ? '公开发布' : '保存私密批注' }}
            </button>
            <button v-else class="community-primary" type="button" @click="openAccount">
              {{ auth.user ? '修改密码' : '登录后保存' }}
            </button>
          </div>
        </form>

        <p v-if="readError" role="alert">
          {{ readError }}
          <button
            type="button"
            @click="loadMore(false, linkedId ?? focused?.id, Boolean(linkedId))"
          >
            重试
          </button>
        </p>
        <LoadingIndicator v-else-if="loading" label="正在加载批注与评论" />
        <p v-else-if="!focused && !entries.length && !draft">当前页面还没有批注或评论。</p>

        <div v-if="!draft || draft.editId || draft.parentId" class="community-list">
          <article
            v-for="entry in focused ? [focused, ...entries] : entries"
            :key="entry.id"
            :class="{ 'community-reply': entry.parentId && entry.id !== focused?.id }"
          >
            <div class="community-meta">
              <strong>{{ entry.author }}</strong>
              <time :datetime="entry.createdAt">{{
                new Date(entry.createdAt).toLocaleDateString('zh-CN')
              }}</time>
              <span v-if="entry.anchor">{{ entry.isPublic ? '公开批注' : '私密批注' }}</span>
              <span v-else>{{ entry.parentId ? '回复' : '评论' }}</span>
            </div>
            <blockquote v-if="entry.anchor"><FormulaText :text="entry.anchor.quote" /></blockquote>
            <FormulaText v-if="entry.body" :text="entry.body" />
            <div class="community-actions">
              <button v-if="entry.anchor" type="button" @click="findOriginal(entry)">
                定位原文
              </button>
              <button v-if="entry.anchor && entry.isPublic" type="button" @click="share(entry)">
                复制共享链接
              </button>
              <button
                v-if="entry.isPublic && !entry.parentId"
                type="button"
                :disabled="busy || Boolean(draft)"
                @click="focused ? startEntry(null, entry.id) : openThread(entry)"
              >
                {{ focused ? '回复' : '查看讨论' }}
              </button>
              <button v-if="entry.owned" type="button" :disabled="busy" @click="edit(entry)">
                编辑
              </button>
              <button v-if="entry.owned" type="button" :disabled="busy" @click="remove(entry)">
                删除
              </button>
            </div>
          </article>
        </div>
        <button v-if="next" type="button" :disabled="loading" @click="loadMore(true)">
          加载更多
        </button>

        <details v-if="legacy.length && !focused" class="community-legacy">
          <summary>本机旧批注（{{ legacy.length }}）</summary>
          <p>可将旧批注保存为账号内的私密批注。</p>
          <article v-for="item in legacy" :key="item.id">
            <blockquote><FormulaText :text="item.text" /></blockquote>
            <FormulaText v-if="item.note" :text="item.note" />
            <button
              type="button"
              :disabled="busy || legacyImported.has(item.id)"
              @click="save(item)"
            >
              {{ legacyImported.has(item.id) ? '已保存' : '保存到账号' }}
            </button>
          </article>
        </details>
      </div>
    </dialog>
  </Teleport>
</template>
