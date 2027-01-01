/**
 * Database course PPT supplements: serve the classroom recording first.
 * Topics explicitly mentioned in the 12-25 review recording or classroom replay notes
 * open by default; extra PPT-only extensions start collapsed and expand on click
 * (or when jumped to from the TOC).
 */

const LINKED_PPT_IDS = new Set([
  // Ch1: 录播 09-04 13:45（数据库与 DBMS）、09-04 14:35（E-R、层次/网状/关系模型、实体属性联系）
  'ppt-c1-concepts',
  'ppt-c1-concept-model-terms',
  'ppt-c1-hier-network',
  // Ch2: 复习录音点名关系代数与除法；录播 09-11 13:45（域、元组、外码）
  'ppt-c2-cartesian-formal',
  'ppt-c2-algebra-priority',
  'ppt-c2-join-comparison',
  'ppt-c2-division-join-examples',
  'ppt-c2-foreign-key-pitfalls',
  // Ch3: 复习录音 04:53–06:11 点名“数据查询、视图”；录播提及 DDL、LIKE/NULL、相关子查询
  'ppt-c3-schema-table',
  'ppt-c3-like-null-order',
  'ppt-c3-subquery-replace',
  'ppt-c3-view-details',
  // Ch4: 复习录音 07:10 点名“授权 GRANT/REVOKE、角色”；录播提及 DAC/MAC、审计
  'ppt-c4-mac-rules',
  'ppt-c4-role-view-audit',
  // Ch5: 复习录音 07:52–10:24 点名三类完整性与触发器
  'ppt-c5-named-constraints',
  'ppt-c5-trigger-chain-order',
  // Ch6: 复习录音 11:16–13:13 点名候选码/范式判断；含多值依赖与 4NF 推导
  'ppt-c6-bcnf-shortcuts',
  'ppt-c6-mvd-theory',
  // Ch7: 复习录音 14:27 点名“画 E-R 图、转关系模型”
  'ppt-c7-self-join-efficiency',
  // Ch8: 复习录音 15:26–16:47 点名“存储过程/函数、JDBC”（游标本体网页已展开）
  'ppt-c8-named-block-spj',
  'ppt-c8-jdbc-deep',
])

const PPT_RECORDING_NOTE: Record<string, string> = {
  'ppt-c1-concepts': '录播 09-04 13:45 提及数据库与 DBMS',
  'ppt-c1-concept-model-terms': '录播 09-04 14:35 提及 E-R 概念模型',
  'ppt-c1-hier-network': '录播 09-04 14:35 提及层次/网状模型',
  'ppt-c2-cartesian-formal': '录播 09-11 13:45 提及域、关系与元组',
  'ppt-c2-algebra-priority': '复习录音与录播均讲关系代数运算',
  'ppt-c2-join-comparison': '复习录音 02:35 点名自然连接',
  'ppt-c2-division-join-examples': '复习录音与录播点名关系除法',
  'ppt-c2-foreign-key-pitfalls': '录播 09-11 13:45 提及外码',
  'ppt-c3-schema-table': '录播提及 DDL 建表与约束',
  'ppt-c3-like-null-order': '录播提及 LIKE、NULL 与分组',
  'ppt-c3-subquery-replace': '录播提及 EXISTS 与相关子查询',
  'ppt-c3-view-details': '复习录音 05:42 点名视图考点',
  'ppt-c4-mac-rules': '录播提及自主与强制存取控制',
  'ppt-c4-role-view-audit': '复习录音与录播提及角色和审计',
  'ppt-c5-named-constraints': '复习录音点名三类完整性约束',
  'ppt-c5-trigger-chain-order': '复习录音 08:40–10:24 点名触发器',
  'ppt-c6-bcnf-shortcuts': '复习录音 11:16–13:13 点名范式判断',
  'ppt-c6-mvd-theory': '复习录音 4NF 判断关联多值依赖',
  'ppt-c7-self-join-efficiency': '复习录音 14:27 点名 E-R 转关系模型',
  'ppt-c8-named-block-spj': '复习录音 16:03 点名存储过程与函数',
  'ppt-c8-jdbc-deep': '复习录音 15:26 点名 JDBC 类与流程',
}

function isPptExampleReferenced(entry: HTMLElement, h2Id: string): boolean {
  const text = entry.textContent ?? ''
  if (h2Id === 'relational') return /除|连接|关系代数|象集|π|σ|⋈|÷/.test(text)
  if (h2Id === 'sql') return /SELECT|查询|视图|WHERE|SQL/i.test(text)
  if (h2Id === 'theory') return /候选码|范式|闭包|函数依赖|最小/.test(text)
  return false
}

function findOwnerH2Id(el: HTMLElement): string {
  const headings = Array.from(el.ownerDocument.querySelectorAll<HTMLElement>('h2[id]'))
  let current = ''
  for (const h of headings) {
    if (h.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) current = h.id
    else break
  }
  return current
}

export function setPptSectionExpanded(section: HTMLElement, expanded: boolean): void {
  section.dataset.expanded = expanded ? 'true' : 'false'
  section.classList.toggle('is-collapsed', !expanded)
  const body = section.querySelector<HTMLElement>(':scope > .ppt-collapse-body')
  const head = section.querySelector<HTMLElement>(':scope > .ppt-collapse-head')
  if (body) body.hidden = !expanded
  if (head) head.setAttribute('aria-expanded', String(expanded))
}

export function expandParentPptSections(el: HTMLElement): void {
  let parent = el.parentElement
  while (parent) {
    if (parent.classList.contains('ppt-collapsible')) {
      setPptSectionExpanded(parent, true)
    }
    parent = parent.parentElement
  }
}

export function applyDatabasePptFolding(root: HTMLElement): void {
  if (!root.querySelector('.ppt-supplement, .db-tag--ppt')) return
  const doc = root.ownerDocument ?? document

  const wrapSection = (section: HTMLElement, expanded: boolean, note: string) => {
    if (section.dataset.foldReady === 'true') return
    section.dataset.foldReady = 'true'
    section.dataset.recordingLinked = expanded ? 'true' : 'false'
    section.classList.add('ppt-collapsible')
    section.dataset.recordingLinked = expanded ? 'true' : 'false'

    const h3 = section.querySelector<HTMLElement>(':scope > h3')
    const meta = section.querySelector<HTMLElement>(':scope > .db-meta')
    const head = doc.createElement('div')
    head.className = 'ppt-collapse-head'
    head.setAttribute('role', 'button')
    head.tabIndex = 0
    if (h3) head.append(h3)
    if (meta) head.append(meta)

    const statusRow = doc.createElement('div')
    statusRow.className = 'ppt-collapse-status-row'
    const chevron = doc.createElement('span')
    chevron.className = 'ppt-collapse-chevron'
    chevron.textContent = expanded ? '▾' : '▸'
    chevron.setAttribute('aria-hidden', 'true')
    const hint = doc.createElement('span')
    hint.className = expanded ? 'ppt-collapse-hint is-linked' : 'ppt-collapse-hint is-muted'
    hint.textContent = expanded
      ? `课堂录音 / 录播提及 · ${note}（已展开，点击收起）`
      : '录音未展开此细节 · 点击展开本节补充'
    statusRow.append(chevron, hint)
    head.append(statusRow)

    const body = doc.createElement('div')
    body.className = 'ppt-collapse-body'
    while (section.firstChild) body.append(section.firstChild)

    section.append(head, body)
    setPptSectionExpanded(section, expanded)
  }

  root.querySelectorAll<HTMLElement>('section.ppt-supplement').forEach((section) => {
    const id = section.querySelector<HTMLElement>(':scope > h3')?.id ?? ''
    const linked = LINKED_PPT_IDS.has(id)
    wrapSection(section, linked, PPT_RECORDING_NOTE[id] ?? '')
  })

  // PPT-only example cards: keep original inner structure intact for side-by-side pairing,
  // then wrap everything after header (h3 + db-meta) into a collapsible body.
  root.querySelectorAll<HTMLElement>('article.db-entry').forEach((entry) => {
    if (!entry.querySelector('.db-tag--ppt') || entry.dataset.foldReady === 'true') return
    entry.dataset.foldReady = 'true'
    entry.classList.add('ppt-collapsible', 'is-ppt-example')
    const h2Id = findOwnerH2Id(entry)
    const linked = isPptExampleReferenced(entry, h2Id)
    entry.dataset.recordingLinked = linked ? 'true' : 'false'

    const headBlock = doc.createElement('div')
    headBlock.className = 'ppt-collapse-head'
    headBlock.setAttribute('role', 'button')
    headBlock.tabIndex = 0

    const h3 = entry.querySelector(':scope > .db-entry-head h3, :scope > h3, h3')
    if (h3) headBlock.append(h3)
    // Collect all non-heading top-level blocks into body; keep meta line in head when present
    const body = doc.createElement('div')
    body.className = 'ppt-collapse-body'

    const allChildren = [...entry.children] as HTMLElement[]
    // Preserve db-entry layout wrapper if already built: pull its blocks into body
    const moveNode = (node: HTMLElement) => {
      if (
        node.classList.contains('db-meta') &&
        headBlock.querySelectorAll('.db-meta').length === 0
      ) {
        headBlock.append(node)
      } else {
        body.append(node)
      }
    }
    allChildren.forEach((child) => {
      if (child === headBlock) return
      if (child.classList.contains('db-entry-head')) {
        ;[...child.children].forEach((n) => moveNode(n as HTMLElement))
        child.remove()
      } else {
        moveNode(child)
      }
    })

    const statusRow = doc.createElement('div')
    statusRow.className = 'ppt-collapse-status-row'
    statusRow.innerHTML = `<span class="ppt-collapse-chevron" aria-hidden="true">${linked ? '▾' : '▸'}</span><span class="ppt-collapse-hint ${linked ? 'is-linked' : 'is-muted'}">${
      linked
        ? '关联录音/录播考点 · 已展开（点击收起）'
        : '录音未展开此课件例题 · 点击展开题干与解答'
    }</span>`
    headBlock.append(statusRow)
    entry.prepend(headBlock)
    entry.append(body)
    entry.dataset.layout = 'ready'
    setPptSectionExpanded(entry, linked)
  })
}
