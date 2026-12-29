import type { Ref } from 'vue'
import { enhanceCourseDom } from '../lib/enhanceCourseHtml'
import { renderLatex } from '../lib/renderLatex'
import { buildBankerTable, handleOsAction, mountDspVisuals } from '../lib/courseSimulators'
import { mountClosureLab } from '../lib/closureLab'
import { enhanceSoftwareEngineeringAppendixElement } from '../lib/enhanceSoftwareEngineeringHtml'
import { isAttachmentUrl, openProtectedAttachment } from '../lib/attachmentAccess'
import { setPptSectionExpanded } from '../lib/databasePptFolding'
import type { useAuth } from './useAuth'
import type { useCourseQuiz } from './useCourseQuiz'

const OS_BUTTON_PATTERNS: [RegExp, string][] = [
  [/调度算法.*(?:计算|对比)|计算.*调度|^计算$/i, 'calcScheduling'],
  [/^(?:模拟|开始|运行).*置换/i, 'runPageReplace'],
  [/^(?:运行|检查|执行).*银行家/i, 'runBanker'],
  [/^(?:模拟|计算).*磁盘|开始.*调度/i, 'runDiskSched'],
  [/^载入教材例题$/, '__context_example'],
  [/^(?:添加|新增).*作业|^添加一行$/i, 'addSchedRow'],
]

interface EnhancerOptions {
  root: Ref<HTMLElement | null>
  courseId: () => string
  courseName: () => string
  appendixRaw: () => string | undefined
  layoutMode: Ref<'single' | 'double'>
  auth: ReturnType<typeof useAuth>
  quiz: ReturnType<typeof useCourseQuiz>
  onNavReady: () => void
  onCardHover?: (id: string) => void
  onCardFocus?: (id: string) => void
  onCardLeave?: () => void
}

export function useCourseContentEnhancer(options: EnhancerOptions) {
  let appendixMounted = false
  let appendixPromise: Promise<void> | null = null
  let appendixObserver: IntersectionObserver | undefined
  let dspCleanup: (() => void) | undefined
  let boundRoot: HTMLElement | null = null
  let idleHandle = 0

  async function enhanceMain(el: HTMLElement) {
    appendixMounted = false
    appendixPromise = null
    appendixObserver?.disconnect()
    appendixObserver = undefined
    dspCleanup?.()
    dspCleanup = undefined

    enhanceCourseDom(el)
    bindEvents(el)
    options.quiz.restore(el)
    mountWidgets(el)
    applyDoubleColumnPairs(el, options.layoutMode.value === 'double')
    options.onNavReady()

    // Non-blocking formula & syntax pass after first paint
    scheduleIdle(() => {
      if (!el.isConnected) return
      void renderLatex(el, () => el.isConnected).catch(() => undefined)
      // Prefetch/mount appendix only when browser is idle OR user approaches the slot
      setupAppendixObserver(el)
      options.onNavReady()
    })
  }

  function mountWidgets(scope: ParentNode) {
    scope.querySelectorAll<HTMLElement>('[data-closure-lab]').forEach((slot) => {
      if (slot.dataset.labMounted) return
      slot.dataset.labMounted = 'true'
      mountClosureLab(slot)
    })
    if (options.courseId() === 'dsp' && scope instanceof HTMLElement) {
      dspCleanup = mountDspVisuals(scope)
    } else if (options.courseId() === 'os' && scope.querySelector('#bankerTables')) {
      buildBankerTable(scope as HTMLElement)
    }
  }

  function scheduleIdle(fn: () => void) {
    if (typeof window.requestIdleCallback === 'function') {
      idleHandle = window.requestIdleCallback(() => fn(), { timeout: 1500 })
    } else {
      idleHandle = setTimeout(fn, 120) as unknown as number
    }
  }

  function setupAppendixObserver(el: HTMLElement) {
    if (appendixMounted || !options.appendixRaw()) return
    const slot = el.querySelector<HTMLElement>('#course-appendix-slot')
    if (!slot || typeof IntersectionObserver === 'undefined') return
    appendixObserver = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return
        appendixObserver?.disconnect()
        appendixObserver = undefined
        void mountAppendix()
      },
      { rootMargin: '1600px 0px 1600px 0px' },
    )
    appendixObserver.observe(slot)
  }

  async function mountAppendix(): Promise<void> {
    if (appendixMounted) return
    if (appendixPromise) return appendixPromise
    const raw = options.appendixRaw()
    const root = options.root.value
    if (!raw || !root) return

    appendixPromise = new Promise<void>((resolve) => {
      window.setTimeout(() => {
        const currentRoot = options.root.value
        const slot = currentRoot?.querySelector<HTMLElement>('#course-appendix-slot')
        if (!slot || appendixMounted || currentRoot !== root) {
          appendixPromise = null
          resolve()
          return
        }
        slot.removeAttribute('data-appendix-loading')
        // Inject raw HTML directly once and enhance in place (avoids full string serialize)
        slot.innerHTML = raw
        enhanceSoftwareEngineeringAppendixElement(slot)
        appendixMounted = true
        appendixPromise = null
        enhanceCourseDom(slot)
        options.quiz.restore(slot)
        mountWidgets(slot)
        applyDoubleColumnPairs(currentRoot, options.layoutMode.value === 'double')
        void renderLatex(slot, () => slot.isConnected).catch(() => undefined)
        options.onNavReady()
        resolve()
      }, 0)
    })
    return appendixPromise
  }

  function ensureAppendixNearViewport() {
    if (appendixMounted) return
    const slot = options.root.value?.querySelector<HTMLElement>('#course-appendix-slot')
    if (!slot) return
    const rect = slot.getBoundingClientRect()
    if (rect.top < window.innerHeight + 6000 && rect.bottom > -6000) void mountAppendix()
  }

  function applyDoubleColumnPairs(root: HTMLElement | null, enabled: boolean) {
    if (!root) return
    root.querySelectorAll('.double-pair-row').forEach((row) => {
      const parent = row.parentNode
      if (!parent) return
      while (row.firstChild) parent.insertBefore(row.firstChild, row)
      parent.removeChild(row)
    })
    if (!enabled || window.innerWidth < 1440) return
    const cardSelector =
      '.db-entry:not(.has-subqa-layout), .cg-entry, .quiz-container, .se-book-card, .se-template'
    const kindOf = (el: Element) => {
      if (el.matches('.quiz-container')) return 'quiz'
      if (el.matches('.db-entry')) return 'db'
      if (el.matches('.cg-entry')) return 'cg'
      if (el.matches('.se-book-card')) return 'se'
      return 'other'
    }
    let group: Element[] = []
    let groupKind = ''
    const flush = () => {
      if (group.length < 2) {
        group = []
        return
      }
      for (let i = 0; i < group.length; i += 2) {
        const chunk = group.slice(i, i + 2)
        if (chunk.length < 2) continue
        const wrapper = document.createElement('div')
        wrapper.className = `double-pair-row pair-kind-${groupKind}`
        chunk[0].parentNode?.insertBefore(wrapper, chunk[0])
        chunk.forEach((node) => wrapper.appendChild(node))
      }
      group = []
    }
    for (const el of [...root.children]) {
      if (!el.matches(cardSelector)) {
        flush()
        groupKind = ''
        continue
      }
      const kind = kindOf(el)
      if (group.length && kind !== groupKind) flush()
      groupKind = kind
      group.push(el)
    }
    flush()
  }

  function cleanup() {
    appendixObserver?.disconnect()
    appendixObserver = undefined
    dspCleanup?.()
    dspCleanup = undefined
    if (idleHandle) {
      if (typeof window.cancelIdleCallback === 'function') window.cancelIdleCallback(idleHandle)
      else clearTimeout(idleHandle)
      idleHandle = 0
    }
    unbindEvents()
  }

  function bindEvents(el: HTMLElement) {
    if (boundRoot === el) return
    unbindEvents()
    el.addEventListener('click', onClick, true)
    el.addEventListener('click', onBubbleClick)
    el.addEventListener('change', onChange)
    el.addEventListener('mouseover', onCardMouseOver, true)
    el.addEventListener('mouseleave', onContentMouseLeave)
    el.addEventListener('keydown', onFoldKeydown)
    el.addEventListener('click', onCardClickPin, true)
    boundRoot = el
  }

  function unbindEvents() {
    if (!boundRoot) return
    boundRoot.removeEventListener('click', onClick, true)
    boundRoot.removeEventListener('click', onBubbleClick)
    boundRoot.removeEventListener('change', onChange)
    boundRoot.removeEventListener('mouseover', onCardMouseOver, true)
    boundRoot.removeEventListener('mouseleave', onContentMouseLeave)
    boundRoot.removeEventListener('keydown', onFoldKeydown)
    boundRoot.removeEventListener('click', onCardClickPin, true)
    boundRoot = null
  }

  function onClick(event: MouseEvent) {
    const root = options.root.value
    if (!root) return
    if (options.quiz.handleQuizButton(event)) return

    if (options.courseId() !== 'os') return
    const btn = (event.target as HTMLElement).closest<HTMLButtonElement>('button')
    if (!btn || !root.contains(btn) || btn.hasAttribute('data-os-remove-row')) return
    const text = (btn.textContent ?? '').replace(/\s+/g, '')
    for (const [pattern, action] of OS_BUTTON_PATTERNS) {
      if (!pattern.test(text)) continue
      let resolved = action
      if (action === '__context_example') {
        if (btn.parentElement?.querySelector('#bkResCount')) resolved = 'loadBankerExample'
        else if (btn.parentElement?.querySelector('#pgSeq')) resolved = 'loadPageExample'
        else if (btn.parentElement?.querySelector('#dkQueue')) resolved = 'loadDiskExample'
        else resolved = 'loadSchedExample'
      }
      event.preventDefault()
      event.stopPropagation()
      handleOsAction(root, resolved)
      return
    }
  }

  function onBubbleClick(event: MouseEvent) {
    const root = options.root.value
    if (!root || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return
    const target = event.target as HTMLElement

    const foldHead = target.closest<HTMLElement>('.ppt-collapse-head')
    if (foldHead && root.contains(foldHead) && !target.closest('a, button')) {
      const section = foldHead.closest<HTMLElement>('.ppt-collapsible')
      if (section) {
        event.preventDefault()
        setPptSectionExpanded(section, section.dataset.expanded !== 'true')
      }
      return
    }

    const anchor = target.closest<HTMLAnchorElement>('a[href]')
    if (anchor) {
      const rawHref = anchor.getAttribute('href') || ''
      if (anchor.hasAttribute('download') || isAttachmentUrl(rawHref)) {
        event.preventDefault()
        void openProtectedAttachment(options.auth, rawHref, {
          fileName: anchor.getAttribute('download') || undefined,
          download: anchor.hasAttribute('download') || !/\.pdf(?:$|[?#])/i.test(rawHref),
        })
        return
      }
      if (rawHref.startsWith('#') && rawHref.length > 1) {
        const id = decodeURIComponent(rawHref.slice(1))
        if (document.getElementById(id) || options.appendixRaw()) {
          event.preventDefault()
          window.dispatchEvent(new CustomEvent('course:navigate-anchor', { detail: id }))
        }
      }
      return
    }

    const copyBtn = target.closest<HTMLElement>('.code-copy-btn')
    if (copyBtn) {
      event.preventDefault()
      const pre = (
        copyBtn.closest('.code-block') ?? copyBtn.parentElement?.parentElement
      )?.querySelector('pre')
      if (pre) {
        void navigator.clipboard.writeText(pre.innerText).then(() => {
          const prev = copyBtn.textContent
          copyBtn.textContent = '已复制'
          copyBtn.classList.add('is-copied')
          window.setTimeout(() => {
            copyBtn.textContent = prev
            copyBtn.classList.remove('is-copied')
          }, 1400)
        })
      }
      return
    }

    const removeRow = target.closest<HTMLElement>('[data-os-remove-row]')
    if (removeRow) {
      event.preventDefault()
      removeRow.closest('tr')?.remove()
      return
    }

    const actionTarget = target.closest<HTMLElement>('[data-action-hint]')
    if (actionTarget) {
      const hint = actionTarget.dataset.actionHint
      if (hint === 'checkFill') {
        event.preventDefault()
        options.quiz.checkFill(actionTarget)
        return
      }
      if (hint === 'toggleAnswer') {
        event.preventDefault()
        options.quiz.toggleEssayAnswer(actionTarget)
        return
      }
      if (hint === 'checkQuiz') {
        event.preventDefault()
        options.quiz.checkQuiz(actionTarget)
        return
      }
    }

    const header = target.closest<HTMLElement>(
      '.section-header, h3.collapsible, h4.collapsible, .chapter-header, .card-header',
    )
    if (header && root.contains(header)) {
      const sel = window.getSelection()
      if (sel && !sel.isCollapsed && sel.toString().length > 2) return
      event.preventDefault()
      toggleCollapsibleHeader(header)
    }
  }

  function toggleCollapsibleHeader(header: HTMLElement) {
    if (
      header.classList.contains('section-header') ||
      header.dataset.actionHint === 'toggleSection'
    ) {
      const section = header.closest('.section')
      header.setAttribute(
        'aria-expanded',
        String(!(section?.classList.toggle('collapsed') ?? false)),
      )
      return
    }
    if (
      header.dataset.actionHint === 'toggleCard' ||
      (header.classList.contains('card-header') && header.closest('.is-collapsible-card'))
    ) {
      const card = header.parentElement
      const isOpen = card?.classList.toggle('open') ?? true
      header.classList.toggle('open', isOpen)
      header.setAttribute('aria-expanded', String(isOpen))
      const icon = header.querySelector('.expand-icon')
      if (icon) icon.textContent = isOpen ? '▼' : '▶'
      return
    }
    if (
      header.dataset.actionHint === 'toggleCollapse' ||
      header.classList.contains('collapsible')
    ) {
      const open = header.classList.toggle('open')
      header.nextElementSibling?.classList.toggle('show', open)
      header.setAttribute('aria-expanded', String(open))
    }
  }

  const PARALLEL_CARD_SELECTOR =
    '.double-pair-row > [id], .db-entry[id], .cg-entry[id], .se-book-card[id], .se-template[id]'

  function onContentMouseLeave() {
    options.onCardLeave?.()
  }

  function onCardMouseOver(event: MouseEvent) {
    const card = (event.target as HTMLElement).closest<HTMLElement>(PARALLEL_CARD_SELECTOR)
    if (!card || !card.id) return
    const row = card.closest('.double-pair-row')
    // Only react to hover when card is part of a parallel row OR has its own TOC link
    if (
      row ||
      document.querySelector('#course-sidebar [data-toc-id="' + CSS.escape(card.id) + '"]')
    ) {
      options.onCardHover?.(card.id)
    }
  }

  function onCardClickPin(event: MouseEvent) {
    const card = (event.target as HTMLElement).closest<HTMLElement>(PARALLEL_CARD_SELECTOR)
    if (!card || !card.id) return
    if (
      card.closest('.double-pair-row') ||
      document.querySelector('#course-sidebar [data-toc-id="' + CSS.escape(card.id) + '"]')
    ) {
      options.onCardFocus?.(card.id)
    }
    void event
  }

  function onFoldKeydown(event: KeyboardEvent) {
    if (event.key !== 'Enter' && event.key !== ' ') return
    const t = event.target as HTMLElement
    if (!t.classList.contains('ppt-collapse-head')) return
    event.preventDefault()
    const section = t.closest<HTMLElement>('.ppt-collapsible')
    if (section) setPptSectionExpanded(section, section.dataset.expanded !== 'true')
  }

  function onChange(event: Event) {
    const target = event.target as HTMLInputElement
    if (!(target instanceof HTMLInputElement)) return
    if (target.closest('.quiz-options')) {
      options.quiz.saveSelections(options.root.value)
      return
    }
    const root = options.root.value
    if (!root || options.courseId() !== 'os') return
    if (target.id === 'bkResCount' || target.id === 'bkProcCount') {
      buildBankerTable(root)
    }
  }

  return {
    enhanceMain,
    mountAppendix,
    ensureAppendixNearViewport,
    applyDoubleColumnPairs,
    toggleCollapsibleHeader,
    cleanup,
  }
}
