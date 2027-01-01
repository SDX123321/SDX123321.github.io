/**
 * Applies semantic text colors directly to knowledge keywords based on where
 * the point came from (review recording, PPT slides, or textbook), instead of
 * describing highlight colors in badges or boxes.
 */
const HL_CLASSES = ['hl-core', 'hl-method', 'hl-hot', 'hl-extra', 'hl-ppt'] as const

function paintStrongIn(scope: HTMLElement | Element, cls: (typeof HL_CLASSES)[number]): void {
  scope.querySelectorAll<HTMLElement>('strong').forEach((el) => {
    if (
      el.closest('pre, code, .code-block, .quiz-container, .katex, h1, h2, h3, .ppt-collapse-head')
    )
      return
    if (HL_CLASSES.some((c) => el.classList.contains(c))) return
    el.classList.add(cls)
  })
}

function paintRuleMarks(scope: HTMLElement): void {
  scope.querySelectorAll<HTMLElement>('mark.review-highlight').forEach((el) => {
    if (el.closest('h1, h2')) return
    el.classList.add('hl-hot')
  })
  scope.querySelectorAll<HTMLElement>('u.review-rule').forEach((el) => {
    el.classList.add('hl-extra')
  })
}

const SKIP_KEYWORD_ANCESTOR =
  'code, pre, .code-block, .katex, .katex-display, h1, h2, h3, h4, h5, h6, .ppt-collapse-head, .quiz-container, script, style'

/**
 * Wraps occurrences of key domain terms in plain text nodes with colored <span>s.
 * Never touches formulas, code, headings, or already-colored/strong nodes.
 */
function paintKeywordsInPlainText(
  scope: HTMLElement,
  groups: ReadonlyArray<{ cls: (typeof HL_CLASSES)[number]; terms: readonly string[] }>,
): void {
  const doc = scope.ownerDocument ?? document
  const allTerms = groups
    .flatMap((g) => g.terms.map((t) => ({ term: t, cls: g.cls })))
    // Longer terms first so e.g. 自然连接 wins over 连接
    .sort((a, b) => b.term.length - a.term.length)
  if (!allTerms.length) return

  const escaped = allTerms.map((t) => t.term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  const regex = new RegExp(`(${escaped.join('|')})`, 'g')
  const clsFor = new Map(allTerms.map((t) => [t.term, t.cls]))

  const showText = (doc.defaultView ?? window).NodeFilter.SHOW_TEXT
  const walker = doc.createTreeWalker(scope, showText)
  const targets: Text[] = []
  let cur: Node | null
  while ((cur = walker.nextNode())) {
    const text = cur.nodeValue ?? ''
    if (!text.trim()) continue
    const parent = cur.parentElement
    if (!parent || parent.closest(SKIP_KEYWORD_ANCESTOR)) continue
    if (
      parent.classList.contains('hl-core') ||
      parent.classList.contains('hl-hot') ||
      parent.classList.contains('hl-ppt') ||
      parent.classList.contains('hl-method') ||
      parent.classList.contains('hl-extra') ||
      parent.closest('strong')
    )
      continue
    regex.lastIndex = 0
    if (regex.test(text)) targets.push(cur as Text)
  }

  for (const node of targets) {
    const text = node.nodeValue ?? ''
    regex.lastIndex = 0
    const frag = doc.createDocumentFragment()
    let last = 0
    for (const match of text.matchAll(regex)) {
      const idx = match.index ?? 0
      if (idx > last) frag.append(doc.createTextNode(text.slice(last, idx)))
      const span = doc.createElement('span')
      span.className = clsFor.get(match[0]) ?? 'hl-core'
      span.textContent = match[0]
      frag.append(span)
      last = idx + match[0].length
    }
    if (last < text.length) frag.append(doc.createTextNode(text.slice(last)))
    node.parentNode?.replaceChild(frag, node)
  }
}

export function applyRecordingHighlights(root: HTMLElement): void {
  // 1. Shared classroom replay topics injected from recordings (all courses).
  root.querySelectorAll<HTMLElement>('.course-replay-topics').forEach(paintRuleMarks)
  root.classList.add('key-colored-content')

  // 2. Database: distinguish review-recording points, PPT slide points, textbook examples.
  const isDatabase = Boolean(root.querySelector('.db-tag, section.ppt-supplement'))
  if (isDatabase) {
    root.classList.add('db-key-colored')

    root
      .querySelectorAll<HTMLElement>('article.db-entry, section.ppt-supplement')
      .forEach((entry) => {
        const recTag = entry.querySelector(
          ':scope > .db-meta .db-tag--rec, .db-entry-head .db-tag--rec',
        )
        const pptTag = entry.querySelector('.db-tag--ppt')
        const bookTag = entry.querySelector('.db-tag--book')
        const linked = entry.dataset.recordingLinked === 'true'

        if (recTag || linked) paintStrongIn(entry, 'hl-hot')
        else if (pptTag) paintStrongIn(entry, 'hl-ppt')
        else if (bookTag) paintStrongIn(entry, 'hl-core')
        else paintStrongIn(entry, 'hl-core')
      })

    root
      .querySelectorAll<HTMLElement>('.db-cheat, #templates')
      .forEach((el) => paintStrongIn(el, 'hl-extra'))
    paintKeywordsInPlainText(root, [
      {
        cls: 'hl-hot',
        terms: [
          '候选码',
          '最小依赖集',
          '最小覆盖',
          '自然连接',
          '关系代数',
          '视图',
          '触发器',
          '存储过程',
          '存储函数',
          '游标',
          '主码',
          '外码',
          '三级模式',
        ],
      },
      {
        cls: 'hl-ppt',
        terms: [
          '范式',
          '函数依赖',
          '闭包',
          'BCNF',
          '3NF',
          '1NF',
          '参照完整性',
          '实体完整性',
          '完整性约束',
          'GRANT',
          'REVOKE',
          'E-R 图',
        ],
      },
    ])
    root.querySelectorAll<HTMLElement>('.db-legend').forEach((legend) => {
      legend
        .querySelectorAll<HTMLElement>('.db-tag')
        .forEach((tag) => tag.classList.add('is-plain-tag'))
    })
    return
  }

  // 3. Digital image processing: color terms from the review PPT chapters.
  const isImageCourse = Array.from(
    root.querySelectorAll<HTMLAnchorElement>('a.course-replay-source'),
  ).some((a) => (a.getAttribute('href') ?? '').includes('2026-review.pdf'))
  if (isImageCourse) {
    root.classList.add('image-key-colored')
    const h2s = Array.from(root.querySelectorAll<HTMLHeadingElement>('h2[id]'))
    for (const h2 of h2s) {
      if (h2.id === 'image-exam-forecast') continue
      let node: ChildNode | null = h2.nextSibling
      while (node && !(node instanceof HTMLElement && node.tagName === 'H2')) {
        if (node instanceof HTMLElement) paintStrongIn(node, 'hl-ppt')
        node = node.nextSibling
      }
    }
    paintStrongIn(root.querySelector('#image-exam-forecast')?.parentElement ?? root, 'hl-ppt')
    root
      .querySelectorAll<HTMLElement>('.db-entry')
      .forEach((entry) => paintStrongIn(entry, 'hl-core'))
    paintRuleMarks(root)
    paintKeywordsInPlainText(root, [
      {
        cls: 'hl-hot',
        terms: [
          '直方图均衡化',
          '直方图',
          '中值滤波',
          '阈值分割',
          '阈值',
          '拉普拉斯',
          'Sobel',
          '区域生长',
          '连通',
          '增强',
          '复原',
          '重建',
        ],
      },
      {
        cls: 'hl-ppt',
        terms: [
          '采样',
          '量化',
          '混叠',
          '空间分辨率',
          '灰度分辨率',
          '二值图像',
          '双线性插值',
          '最近邻插值',
          '傅里叶变换',
          'DFT',
          '频域',
          '低通滤波',
          '高通滤波',
        ],
      },
    ])
  }

  // 4. Graphics forecast & exam tables: color answer keywords directly.
  if (root.querySelector('#cg-kp-to-type')) {
    root
      .querySelectorAll<HTMLElement>('#cg-kp-to-type, #cg-mcq-fill-50, #cg-calc-30, #cg-essay-20')
      .forEach((sec) => {
        sec.querySelectorAll<HTMLElement>('strong').forEach((el) => {
          if (el.closest('pre, .katex, h1, h2, h3') || el.classList.length) return
          el.classList.add('hl-hot')
        })
      })
  }
}
