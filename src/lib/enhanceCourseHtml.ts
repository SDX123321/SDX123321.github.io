import { detectCodeLanguage, highlightCode, type CodeLanguage } from './codeHighlight'
import { applyContentComponents } from './applyContentComponents'
import { applyDatabasePptFolding } from './databasePptFolding'
import { applyRecordingHighlights } from './applyRecordingHighlights'

export interface CourseTocItem {
  id: string
  label: string
  level: 2 | 3
  children?: CourseTocItem[]
}

const SOLUTION_MARKER_RE =
  /(?:<strong>\s*(?:解[：:]|解答[：:]|解析[：:]|参考答案[：:])|<(?:p|div)[^>]*>\s*<strong>\s*(?:解[：:]|解\s|解：|分析[：:]|参考答案[：:]))/i

function slugify(text: string, fallback: string): string {
  const cleaned = text
    .toLowerCase()
    .replace(/<[^>]+>/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
  return cleaned || fallback
}

function ensureIds(root: ParentNode, reserved: Set<string>) {
  let counter = 0
  root.querySelectorAll<HTMLElement>('h2, h3').forEach((heading) => {
    if (heading.closest('.course-replay-topics')) return
    if (heading.id) {
      reserved.add(heading.id)
      return
    }
    const base = slugify(heading.textContent ?? '', `section-${++counter}`)
    let id = base
    let suffix = 2
    while (reserved.has(id)) id = `${base}-${suffix++}`
    heading.id = id
    reserved.add(id)
  })
}

function wrapCodeBlocks(root: ParentNode) {
  root.querySelectorAll<HTMLPreElement>('pre').forEach((pre) => {
    if (pre.closest('.code-block')) return
    const codeEl = pre.querySelector('code')
    const raw = (codeEl ?? pre).textContent ?? ''
    const language: CodeLanguage = pre.dataset.language
      ? (pre.dataset.language as CodeLanguage)
      : detectCodeLanguage(raw)

    const labels: Record<CodeLanguage, string> = {
      sql: 'SQL',
      java: 'Java',
      c: 'C / C++',
      algebra: '关系代数',
      schema: '关系模式',
      text: '代码 / 示例',
    }
    const doc = root.ownerDocument ?? document
    const wrapper = doc.createElement('div')
    wrapper.className = `code-block code-lang-${language}${language === 'text' ? ' code-block-plain' : ''}`
    const bar = doc.createElement('div')
    bar.className = 'code-block-bar'
    bar.innerHTML = `<span class="code-block-lang">${labels[language]}</span><button type="button" class="code-copy-btn" aria-label="复制代码">复制</button>`
    pre.parentNode?.insertBefore(wrapper, pre)
    wrapper.append(bar, pre)
    pre.classList.remove('code-plain')
    pre.dataset.language = language
    pre.innerHTML = highlightCode(raw, language)
  })
}

/**
 * Removes legacy inline handlers authored for standalone static pages. Inline
 * handlers run before delegated Vue listeners and otherwise throw
 * `ReferenceError: toggleSection is not defined` or double-submit quizzes.
 * CourseView delegates all behaviour from the clean semantic classes.
 */
function stripInlineHandlers(root: ParentNode) {
  root.querySelectorAll<HTMLElement>('[style*="border-left"]').forEach((el) => {
    el.style.removeProperty('border-left')
    el.style.removeProperty('border-left-color')
    el.style.removeProperty('border-left-width')
  })
  root
    .querySelectorAll<HTMLElement>('[onclick], [onchange], [onmouseover], [onmouseout]')
    .forEach((el) => {
      const onclick = el.getAttribute('onclick') ?? ''
      if (onclick) el.dataset.actionHint = onclick.replace(/\s*\(.*$/, '')
      for (const attr of ['onclick', 'onchange', 'onmouseover', 'onmouseout'])
        el.removeAttribute(attr)
    })

  root
    .querySelectorAll<HTMLElement>('.section-header[data-action-hint="toggleSection"]')
    .forEach((el) => {
      el.setAttribute('role', 'button')
      el.setAttribute('tabindex', '0')
      el.setAttribute('aria-expanded', String(!el.parentElement?.classList.contains('collapsed')))
    })
  root
    .querySelectorAll<HTMLElement>(
      'h3.collapsible, h4.collapsible, .collapsible[data-action-hint="toggleCollapse"]',
    )
    .forEach((el) => {
      el.setAttribute('role', 'button')
      el.setAttribute('tabindex', '0')
      el.setAttribute(
        'aria-expanded',
        String(el.classList.contains('open') || el.nextElementSibling?.classList.contains('show')),
      )
    })
  root
    .querySelectorAll<HTMLElement>('.card-header[data-action-hint="toggleCard"]')
    .forEach((el) => {
      const card = el.parentElement
      card?.classList.add('is-collapsible-card', 'open')
      el.setAttribute('role', 'button')
      el.setAttribute('tabindex', '0')
      el.setAttribute('aria-expanded', 'true')
    })
}

/**
 * Splits inline Q&A blocks into side-by-side stem / solution columns on wide screens.
 * Markup stays linear and readable on narrow screens and in print.
 */
function structureInlineExamples(root: ParentNode) {
  const doc = root.ownerDocument ?? document
  root.querySelectorAll<HTMLElement>('.example, .kb .example').forEach((box) => {
    if (box.dataset.split === 'done' || box.querySelector('svg')) return
    const html = box.innerHTML
    const marker = html.search(SOLUTION_MARKER_RE)
    if (marker > 0) {
      const stemHtml = html.slice(0, marker).trim()
      const solutionHtml = html.slice(marker).trim()
      if (stemHtml.replace(/<[^>]+>/g, '').trim().length < 2) return
      const stem = doc.createElement('div')
      stem.className = 'example-stem'
      stem.innerHTML = stemHtml
      const solution = doc.createElement('div')
      solution.className = 'example-solution'
      solution.innerHTML = solutionHtml
      box.innerHTML = ''
      box.classList.add('example-split')
      box.append(stem, solution)
      box.dataset.split = 'done'
    }
  })

  root.querySelectorAll<HTMLElement>('.db-entry').forEach((entry) => {
    if (entry.dataset.layout === 'ready') return
    entry.dataset.layout = 'ready'

    // Multi-subquestion format (h4 + code/result repeated): pair EACH sub-question side-by-side
    // so a stem and its answer stay directly adjacent, with a full-width summary at the bottom.
    const subHeadings = [...entry.children].filter(
      (el): el is HTMLElement => el instanceof HTMLElement && el.tagName === 'H4',
    )
    if (subHeadings.length >= 2) {
      const doc = root.ownerDocument ?? document
      const children = [...entry.children] as HTMLElement[]
      const headNodes: HTMLElement[] = []
      let i = 0
      while (i < children.length && children[i].tagName !== 'H4') {
        if (!children[i].classList.contains('db-answer')) headNodes.push(children[i])
        i++
      }

      const blocksWrap = doc.createElement('div')
      blocksWrap.className = 'db-subqa-list'
      while (i < children.length) {
        const node = children[i]
        if (node.classList.contains('db-answer')) break
        if (node.tagName === 'H4') {
          const qBlock = doc.createElement('div')
          qBlock.className = 'db-subqa'
          const qStem = doc.createElement('div')
          qStem.className = 'db-subqa-stem'
          const qAns = doc.createElement('div')
          qAns.className = 'db-subqa-ans'
          const label = doc.createElement('div')
          label.className = 'example-pane-label is-stem'
          label.textContent = '题目'
          qStem.append(label, node.cloneNode(true))
          node.remove()
          i++

          // Collect content until next H4 or db-answer; first code block(s) go to answer column if paired with result text,
          // or put question text in left and formula+result in right.
          const bucket: HTMLElement[] = []
          while (
            i < children.length &&
            children[i].tagName !== 'H4' &&
            !children[i].classList.contains('db-answer')
          ) {
            const item = children[i]
            if (
              !item.classList.contains('db-meta') &&
              !item.classList.contains('example-pane-label')
            ) {
              bucket.push(item)
            }
            item.remove()
            i++
          }
          // If there is a pre/formula plus following result/explanation, put formula + result on the right;
          // if a block has its own explanatory text (like 思路), keep formula and result/explanation on right.
          const firstPre = bucket.findIndex(
            (el) => el.tagName === 'PRE' || el.classList.contains('code-block'),
          )
          if (firstPre >= 0) {
            // Move any leading pure-question text before formula into stem
            for (let k = 0; k < firstPre; k++) qStem.append(bucket[k])
            for (let k = firstPre; k < bucket.length; k++) qAns.append(bucket[k])
          } else {
            bucket.forEach((el) => qAns.append(el))
          }
          const ansLabel = doc.createElement('div')
          ansLabel.className = 'example-pane-label'
          ansLabel.textContent = '答案与解析'
          qAns.prepend(ansLabel)
          qBlock.append(qStem, qAns)
          blocksWrap.append(qBlock)
        } else {
          blocksWrap.append(node)
          node.remove()
          i++
        }
      }

      // Any trailing db-answer block becomes a clean full-width summary
      const tailSummary = doc.createElement('div')
      tailSummary.className = 'db-subqa-summary'
      for (const node of [...entry.children]) {
        if (node.classList.contains('db-answer') || !node.classList.contains('db-subqa-list')) {
          if (node.classList.contains('db-answer')) tailSummary.append(node)
          else if (!node.classList.contains('db-subqa-list')) tailSummary.append(node)
        }
      }
      entry.innerHTML = ''
      const header = doc.createElement('header')
      header.className = 'db-entry-head'
      header.append(...headNodes)
      entry.append(header, blocksWrap)
      if (tailSummary.children.length) entry.append(tailSummary)
      entry.classList.add('has-subqa-layout')
      return
    }

    const children = [...entry.children] as HTMLElement[]
    const headNodes: HTMLElement[] = []
    const stemNodes: HTMLElement[] = []
    const answerNodes: HTMLElement[] = []
    let mode: 'head' | 'stem' | 'answer' = 'head'
    let sawAnswerBlock = false

    for (const child of children) {
      if (mode === 'head' && (child.tagName === 'H3' || child.classList.contains('db-meta'))) {
        headNodes.push(child)
        continue
      }
      if (child.classList.contains('db-answer')) {
        mode = 'answer'
        sawAnswerBlock = true
        while (child.firstChild)
          answerNodes.push(child.removeChild(child.firstChild) as HTMLElement)
        continue
      }
      if (
        mode !== 'answer' &&
        /^<strong>\s*(?:答[：:]|解[：:]|参考答案[：:])/.test(child.outerHTML ?? '')
      ) {
        mode = 'answer'
        answerNodes.push(child)
        continue
      }
      if (mode !== 'answer') {
        mode = 'stem'
        stemNodes.push(child)
      } else {
        answerNodes.push(child)
      }
    }

    const hasNonPreStem = stemNodes.some(
      (el) => el.tagName === 'P' || el.tagName === 'UL' || el.tagName === 'OL',
    )
    const canPairCodeWithPoints =
      !sawAnswerBlock &&
      stemNodes[0]?.tagName === 'PRE' &&
      stemNodes.some((el) => el.classList.contains('db-points'))
    const titleIsQuestion =
      !sawAnswerBlock &&
      !hasNonPreStem &&
      stemNodes.length > 0 &&
      stemNodes.every((el) => el.classList.contains('db-points'))

    if ((sawAnswerBlock && stemNodes.length > 0) || canPairCodeWithPoints || titleIsQuestion) {
      if (canPairCodeWithPoints) {
        const pointsIdx = stemNodes.findIndex((el) => el.classList.contains('db-points'))
        answerNodes.push(...stemNodes.splice(pointsIdx))
      }
      if (titleIsQuestion) {
        answerNodes.push(...stemNodes.splice(0))
      }
      const head = doc.createElement('header')
      head.className = 'db-entry-head'
      head.append(...headNodes)
      const grid = doc.createElement('div')
      grid.className = 'db-entry-grid'
      const stem = doc.createElement('div')
      stem.className = 'db-entry-stem'
      stem.append(...stemNodes)
      const answer = doc.createElement('div')
      answer.className = 'db-entry-solution'
      const label = doc.createElement('div')
      label.className = 'example-pane-label'
      label.textContent = sawAnswerBlock || titleIsQuestion ? '题解' : '思路与解析'
      answer.append(label, ...answerNodes)
      const stemLabel = doc.createElement('div')
      stemLabel.className = 'example-pane-label is-stem'
      stemLabel.textContent = titleIsQuestion
        ? '考查内容'
        : stemNodes[0]?.tagName === 'PRE' && !stemNodes.some((el) => el.tagName === 'P')
          ? '参考写法'
          : '题干'
      stem.prepend(stemLabel)
      if (titleIsQuestion) {
        const questionText = doc.createElement('p')
        questionText.className = 'db-stem-question'
        questionText.innerHTML = headNodes[0]?.innerHTML ?? ''
        stemLabel.after(questionText)
      }
      grid.append(stem, answer)
      entry.classList.add('has-side-solution')
      entry.append(head, grid)
    }
  })

  // Soft-eng cards with a textbook question: question on the left, explanation/notes on the right.
  root.querySelectorAll<HTMLElement>('.se-book-card').forEach((card) => {
    if (card.dataset.layout === 'ready') return
    card.dataset.layout = 'ready'
    const body = card.querySelector<HTMLElement>(':scope > .se-book-body')
    const bookText = body?.querySelector<HTMLElement>(':scope > .se-book-text')
    const question = bookText?.querySelector<HTMLElement>(':scope > .se-exam-question')
    const note = body?.querySelector<HTMLElement>(':scope > .se-margin-note')
    if (!body || !bookText || !question || !note) return
    const stemPane = doc.createElement('div')
    stemPane.className = 'se-stem-pane'
    stemPane.appendChild(question)
    while (bookText.firstElementChild) {
      stemPane.appendChild(bookText.firstElementChild)
    }
    bookText.remove()
    body.prepend(stemPane)
    question.classList.add('se-question-pane')
    note.classList.add('se-solution-pane')
    body.classList.add('se-split-layout')
  })
}

function collectToc(root: ParentNode): CourseTocItem[] {
  const items: CourseTocItem[] = []
  const stack: CourseTocItem[] = []
  root.querySelectorAll<HTMLHeadingElement>('h2[id], h3[id]').forEach((heading) => {
    if (heading.closest('.course-replay-topics')) return
    if (heading.matches('h4, h5, h6')) return
    // Examples themselves become subitems of their chapter; keep H3s only when meaningful.
    const inExample = Boolean(heading.closest('.db-entry, .se-book-card'))
    if (inExample && heading.tagName === 'H3') {
      // Keep worked-example titles only if explicitly given an id in source.
      return
    }
    const text = (heading.textContent ?? '').replace(/\s+/g, ' ').trim()
    if (!text) return
    const level = heading.tagName === 'H2' ? 2 : 3
    const node: CourseTocItem = { id: heading.id, label: text, level }
    if (level === 2) {
      items.push(node)
      stack.length = 0
      stack.push(node)
    } else {
      const parent = stack[0]
      if (parent) {
        parent.children ??= []
        parent.children.push(node)
      } else {
        items.push(node)
      }
    }
  })
  return items
}

export function enhanceCourseDom(root: HTMLElement): CourseTocItem[] {
  root.querySelectorAll('[id]').forEach((el) => {
    if (!reservedGlobal.has(el.id)) reservedGlobal.add(el.id)
  })
  const reserved = new Set<string>()
  root.querySelectorAll<HTMLElement>('[id]').forEach((el) => reserved.add(el.id))
  ensureIds(root, reserved)
  stripInlineHandlers(root)
  structureInlineExamples(root)
  wrapCodeBlocks(root)
  applyContentComponents(root)
  applyDatabasePptFolding(root)
  applyRecordingHighlights(root)
  wrapCodeBlocks(root)
  return collectToc(root)
}

const reservedGlobal = new Set<string>()
