export interface ClosurePreset {
  id: string
  title: string
  attrs: string[]
  fds: { lhs: string; rhs: string }[]
  note: string
}

export const CLOSURE_PRESETS: ClosurePreset[] = [
  {
    id: 'slc',
    title: 'S-L-C 部分与传递依赖',
    attrs: ['S', 'C', 'H', 'G'],
    fds: [
      { lhs: 'S', rhs: 'H' },
      { lhs: 'H', rhs: 'G' },
      { lhs: 'SC', rhs: 'G' },
    ],
    note: 'S=学号，C=课程号，H=系，G=系主任。点 S 观察部分依赖，点 SC 观察完整候选码证明，再试删 SC 里的 C 看极小性判断。',
  },
  {
    id: 'ex611',
    title: '课本例 6.11 闭包计算',
    attrs: ['A', 'B', 'C', 'D', 'E'],
    fds: [
      { lhs: 'AB', rhs: 'C' },
      { lhs: 'B', rhs: 'D' },
      { lhs: 'C', rhs: 'E' },
      { lhs: 'EC', rhs: 'B' },
      { lhs: 'AC', rhs: 'B' },
    ],
    note: '教材 P187 例 6.11：选 AB 看两轮扩张得到闭包 ABCDE，并自动做去掉 A、去掉 B 的极小性验证。',
  },
  {
    id: 'ex6-4',
    title: '复习课点名 · 习题 6 第 4 题',
    attrs: ['A', 'B', 'C', 'D', 'E'],
    fds: [
      { lhs: 'B', rhs: 'D' },
      { lhs: 'DE', rhs: 'C' },
      { lhs: 'EC', rhs: 'B' },
    ],
    note: '习题 6 第 4 题：选 ABE、ACE 或 ADE 看完整「求闭包 + 逐属性删减证极小」的标准答题格式；点「列出全部候选码」看完整求码过程。',
  },
  {
    id: 'ex6-6',
    title: '3NF 但不是 BCNF 的经典组',
    attrs: ['A', 'B', 'C', 'D', 'E'],
    fds: [
      { lhs: 'A', rhs: 'B' },
      { lhs: 'BC', rhs: 'D' },
      { lhs: 'DE', rhs: 'A' },
    ],
    note: '习题 6 第 6 题②③：候选码为 ACE、BCE、CDE。选好候选码后下方同步给出 3NF 与 BCNF 的标准判断步骤。',
  },
]

export interface ClosureStep {
  level: number
  before: string[]
  added: string[]
  closure: string[]
  triggered: string[]
  detail: { fd: string; lhs: string; rhs: string; already: boolean }[]
}

function sortBy(attrs: string[], subset: Set<string>): string[] {
  return attrs.filter((a) => subset.has(a))
}

export function computeClosureTrace(
  attrs: string[],
  fds: { lhs: string; rhs: string }[],
  start: string[],
): ClosureStep[] {
  const universe = new Set(attrs)
  const current = new Set(start.filter((c) => universe.has(c)))
  const steps: ClosureStep[] = [
    {
      level: 0,
      before: [...current],
      added: [],
      closure: sortBy(attrs, current),
      triggered: [],
      detail: [],
    },
  ]
  let guard = 0
  while (guard++ < 40) {
    const beforeSet = new Set(current)
    const triggered: string[] = []
    const detail: ClosureStep['detail'] = []
    // Process one rule at a time within the round so cascading in same round is explained faithfully
    for (const fd of fds) {
      const lhs = fd.lhs.split('').filter(Boolean)
      const rhs = fd.rhs.split('').filter(Boolean)
      if (lhs.every((c) => beforeSet.has(c))) {
        const newOnes = rhs.filter((c) => universe.has(c) && !current.has(c))
        if (newOnes.length) {
          for (const c of newOnes) current.add(c)
          triggered.push(`${fd.lhs}→${fd.rhs}`)
          detail.push({
            fd: `${fd.lhs}→${fd.rhs}`,
            lhs: fd.lhs,
            rhs: newOnes.join(''),
            already: false,
          })
        }
      } else {
        detail.push({ fd: `${fd.lhs}→${fd.rhs}`, lhs: fd.lhs, rhs: fd.rhs, already: true })
      }
    }
    const now = sortBy(attrs, current)
    const prev = sortBy(attrs, beforeSet)
    const added = now.filter((c) => !prev.includes(c))
    steps.push({
      level: steps.length,
      before: prev,
      added,
      closure: now,
      triggered,
      detail,
    })
    if (added.length === 0 || current.size === universe.size) break
  }
  return steps
}

function closureOf(attrs: string[], fds: { lhs: string; rhs: string }[], subset: string[]) {
  const s = computeClosureTrace(attrs, fds, subset)
  return s.at(-1)!.closure
}

function findMinimalKeys(attrs: string[], fds: { lhs: string; rhs: string }[]): string[] {
  const results: string[] = []
  const maxSize = Math.min(attrs.length, 5)
  for (let size = 1; size <= maxSize; size++) {
    const walk = (prefix: string[], startIdx: number) => {
      if (prefix.length === size) {
        const key = prefix.join('')
        if (closureOf(attrs, fds, prefix).length !== attrs.length) return
        if (results.some((k) => [...k].every((ch) => key.includes(ch)))) return
        results.push(key)
        return
      }
      for (let i = startIdx; i < attrs.length; i++) walk([...prefix, attrs[i]], i + 1)
    }
    walk([], 0)
  }
  return results
}

function fdText(fds: { lhs: string; rhs: string }[]) {
  return fds.map((fd) => `${fd.lhs}→${fd.rhs}`).join('、')
}

function parseFdText(text: string, universe: Set<string>) {
  const parts = text
    .split(/[,，;；\n]+/)
    .map((s) => s.trim())
    .filter(Boolean)
  const fds: { lhs: string; rhs: string }[] = []
  for (const part of parts) {
    const m = part.match(/^([A-Za-z]+)\s*(?:→|->|:)\s*([A-Za-z]+)$/)
    if (!m) return null
    const lhs = m[1].toUpperCase().split('')
    const rhs = m[2].toUpperCase().split('')
    if (![...lhs, ...rhs].every((ch) => universe.has(ch))) return null
    fds.push({ lhs: lhs.join(''), rhs: rhs.join('') })
  }
  return fds.length ? fds : null
}

function escapeHtml(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

export function mountClosureLab(container: HTMLElement): void {
  const state = {
    presetIndex: 0,
    selected: new Set<string>(['S']),
    customFds: null as { lhs: string; rhs: string }[] | null,
    showAllKeysProof: false,
  }

  container.innerHTML = `
    <div class="closure-lab-header">
      <div>
        <strong class="closure-lab-title">函数依赖闭包与候选码推导</strong>
        <p class="closure-lab-sub">在左侧选定起始属性 X，右侧给出与当前 X 完全对应的考试标准解题流程（每步算式、用到的依赖、闭包结果、超码与极小性验证），可直接对照着写到卷面上。</p>
      </div>
    </div>
    <div class="closure-presets" role="group" aria-label="选择预设函数依赖集"></div>
    <div class="closure-split">
      <aside class="closure-controls">
        <div class="closure-control-block">
          <div class="closure-block-label">1. 当前函数依赖集 F</div>
          <div class="closure-fd-list" data-role="fd-line"></div>
          <label class="closure-custom-field">
            <span>自定义 F（格式如 A→BC, CD→E）：</span>
            <input type="text" data-role="custom-fd" placeholder="留空则使用所选预设" aria-label="自定义函数依赖集" />
          </label>
          <p class="closure-input-error" data-role="error" role="alert"></p>
        </div>
        <div class="closure-control-block">
          <div class="closure-block-label">2. 选择待验证的属性集 X</div>
          <div class="closure-attr-grid" data-role="attr-buttons"></div>
          <div class="closure-quick-picks" data-role="quick-picks"></div>
          <div class="closure-action-row">
            <button type="button" class="closure-btn" data-action="clear">清空 X</button>
            <button type="button" class="closure-btn" data-action="all">选全集 U</button>
            <span class="closure-x-chip">X = <strong data-role="x-display">∅</strong></span>
          </div>
        </div>
        <div class="closure-control-block">
          <label class="closure-toggle-row">
            <input type="checkbox" data-role="show-all-keys" />
            同时展示「求全部候选码」完整解题模板
          </label>
        </div>
      </aside>
      <section class="closure-proof-pane" data-role="result" aria-live="polite"></section>
    </div>
  `

  const presetWrap = container.querySelector<HTMLElement>('.closure-presets')!
  CLOSURE_PRESETS.forEach((preset, index) => {
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = 'closure-preset-btn'
    btn.textContent = preset.title
    btn.addEventListener('click', () => {
      state.presetIndex = index
      state.customFds = null
      const input = container.querySelector<HTMLInputElement>('[data-role="custom-fd"]')
      if (input) input.value = ''
      state.selected = new Set(preset.attrs.slice(0, 1))
      render()
    })
    presetWrap.appendChild(btn)
  })

  container
    .querySelector<HTMLInputElement>('[data-role="custom-fd"]')!
    .addEventListener('input', (ev) => {
      const value = (ev.target as HTMLInputElement).value.trim()
      const preset = CLOSURE_PRESETS[state.presetIndex]
      if (!value) {
        state.customFds = null
        render()
        return
      }
      const parsed = parseFdText(value, new Set(preset.attrs))
      if (parsed) {
        state.customFds = parsed
        render()
      } else {
        container.querySelector<HTMLElement>('[data-role="error"]')!.textContent =
          '格式示例：A→BC, CD→E（属性须为当前集合中的大写字母）'
      }
    })

  container
    .querySelector<HTMLInputElement>('[data-role="show-all-keys"]')!
    .addEventListener('change', (ev) => {
      state.showAllKeysProof = (ev.target as HTMLInputElement).checked
      render()
    })

  container.addEventListener('click', (ev) => {
    const btn = (ev.target as HTMLElement).closest<HTMLButtonElement>('button')
    if (!btn) return
    if (btn.dataset.attr) {
      const a = btn.dataset.attr
      if (state.selected.has(a)) state.selected.delete(a)
      else state.selected.add(a)
      render()
    } else if (btn.dataset.pick) {
      state.selected = new Set(btn.dataset.pick.split(''))
      render()
    } else if (btn.dataset.action === 'clear') {
      state.selected.clear()
      render()
    } else if (btn.dataset.action === 'all') {
      state.selected = new Set(CLOSURE_PRESETS[state.presetIndex].attrs)
      render()
    }
  })

  function renderSingleProof(
    attrs: string[],
    fds: { lhs: string; rhs: string }[],
    start: string[],
  ): string {
    const U = attrs.join('')
    const Ustr = `{${U}}`
    if (!start.length) {
      return `<div class="closure-empty-proof">
        <h4>标准解题流程预览</h4>
        <p>请在左侧第 2 步点选至少一个属性（例如点选 <button type="button" class="closure-inline-pick" data-pick="${attrs.slice(0, 2).join('')}">${attrs.slice(0, 2).join('')}</button>），这里会立即生成与所选 X 对应的完整推导答案。</p>
        <div class="closure-template">
          <p><strong>题型模板：证明属性组 X 是（或不是）R 的候选码</strong></p>
          <ol>
            <li>写出已知条件：属性全集 U = ${Ustr}，函数依赖集 F = { ${escapeHtml(fdText(fds))} }。</li>
            <li>按算法 6.1 逐轮计算属性闭包 X⁺（只使用左部完全包含于当前闭包的依赖）。</li>
            <li>比较 X⁺ 与 U：若 X⁺ ≠ U，直接下结论「X 不是超码，因此不是候选码」。</li>
            <li>若 X⁺ = U，继续做<strong>极小性检验</strong>：对 X 中每一个属性 Aᵢ，验证 (X − Aᵢ)⁺ 是否仍等于 U；只有当所有真子集闭包都不等于 U 时，才能证明 X 是候选码。</li>
          </ol>
        </div>
      </div>`
    }

    const steps = computeClosureTrace(attrs, fds, start)
    const finalCl = steps.at(-1)!.closure
    const isSuperKey = finalCl.length === attrs.length

    // Step A: closure rounds formatted as exam-ready equations
    const roundBlocks = steps
      .map((step, idx) => {
        if (idx === 0) {
          return `<div class="closure-proof-row">
          <span class="closure-step-no">初始</span>
          <div><strong>X⁽⁰⁾ = {${step.closure.join(', ')}}</strong>（取所选属性集 X 作为闭包起点）</div>
        </div>`
        }
        const ruleExplain = step.detail.length
          ? step.detail
              .map((d) =>
                d.already
                  ? `<span class="is-muted">${escapeHtml(d.fd)}（左部 ${d.lhs} 未全在当前闭包中，本轮不能用）</span>`
                  : `${escapeHtml(d.fd)}（左部已齐，右部新增 ${d.rhs}）`,
              )
              .join('；')
          : '本轮没有任何依赖的左部被包含'
        const last = idx === steps.length - 1
        const note = last
          ? step.added.length === 0
            ? `闭包不再增加，算法终止：X⁺ = {${step.closure.join(', ')}}`
            : `已覆盖全部属性 U，算法终止：X⁺ = {${step.closure.join(', ')}} = U`
          : `得到 X⁽${step.level}⁾ = {${step.closure.join(', ')}} ≠ X⁽${idx - 1}⁾，继续下一轮`
        return `<div class="closure-proof-row">
        <span class="closure-step-no">第 ${idx} 轮</span>
        <div>
          <div class="closure-rule-explain">${ruleExplain}</div>
          <div><strong>算式：</strong>X⁽${idx}⁾ = {${step.before.join(', ')}} ∪ {${step.added.join(', ')}} = <strong>{${step.closure.join(', ')}}</strong></div>
          <div class="closure-step-note">${note}</div>
        </div>
      </div>`
      })
      .join('')

    // Minimality verification (if superkey)
    let minimalSection = ''
    let isCandidate = false
    if (isSuperKey) {
      const removalRows = start
        .map((attr) => {
          const sub = start.filter((c) => c !== attr)
          const subCl = closureOf(attrs, fds, sub)
          const reachesU = subCl.length === attrs.length
          const detailMsg = reachesU
            ? `= U（仍含超码，说明 ${attr} 多余）`
            : `≠ U（缺属性 ${attrs.filter((c) => !subCl.includes(c)).join('、')}）`
          return `<li><strong>去掉 ${attr}</strong>：(${sub.join('')})⁺ = {${subCl.join(', ')}} ${detailMsg}</li>`
        })
        .join('')
      const anySubsetReachesU = start.some(
        (attr) =>
          closureOf(
            attrs,
            fds,
            start.filter((c) => c !== attr),
          ).length === attrs.length,
      )
      isCandidate = !anySubsetReachesU
      minimalSection = `<div class="closure-proof-section">
        <h4>第二步：极小性检验（验证能否去掉 X 中的某个属性）</h4>
        <ul class="closure-min-list">${removalRows}</ul>
        <p class="closure-conclusion ${isCandidate ? 'is-pass' : 'is-fail'}">${
          isCandidate
            ? `结论：去掉 X 中任何一个属性后闭包都不再等于 U，满足极小性，因此 <strong>X = {${start.join(', ')}} 是 R 的候选码</strong>。`
            : `结论：存在某个属性去掉后仍能推出 U，说明 X 不是极小的，<strong>X 只是超码，不是候选码</strong>（请改选 X 的真子集再验证）。`
        }</p>
      </div>`
    }

    return `
      <div class="closure-proof-section">
        <h4>第一步：求属性闭包 X⁺（算法 6.1，P186）</h4>
        <p class="closure-known-line">已知 U = ${Ustr}，X = {${start.join(', ')}}，F = { ${escapeHtml(fdText(fds))} }。</p>
        ${roundBlocks}
      </div>
      ${
        isSuperKey
          ? minimalSection
          : `<div class="closure-conclusion is-fail"><strong>结论</strong>：最终闭包 X⁺ = {${finalCl.join(', ')}} ≠ U（还缺少属性 ${attrs.filter((c) => !finalCl.includes(c)).join('、')}），所以 X = {${start.join(', ')}} 不能唯一决定全表，<strong>不是超码，更不是候选码</strong>。请补充能推出缺失属性的字母后再次验证。</div>`
      }
    `
  }

  function renderAllKeysProof(attrs: string[], fds: { lhs: string; rhs: string }[]): string {
    const allAttrsInRhs = new Set(fds.flatMap((f) => f.rhs.split('')))
    const mustHave = attrs.filter((a) => !allAttrsInRhs.has(a))
    const singleClosures = attrs
      .map((a) => `${a}⁺ = {${closureOf(attrs, fds, [a]).join(', ')}}`)
      .join('；')
    const keys = findMinimalKeys(attrs, fds)
    return `<div class="closure-allkeys-box">
      <h4>附：求 R 的全部候选码（标准手算模板）</h4>
      <ol>
        <li><strong>筛必属属性</strong>：遍历 F 的所有右部，属性 {${attrs.join(', ')}} 中从未在右部出现的属性为 <strong>{${mustHave.length ? mustHave.join(', ') : '无'}}</strong>${mustHave.length ? '，它们必定包含于每一个候选码中' : '，说明所有属性都需要在组合闭包中尝试'}。</li>
        <li><strong>算单属性闭包</strong>：${escapeHtml(singleClosures)}。${attrs.some((a) => closureOf(attrs, fds, [a]).length === attrs.length) ? '其中闭包等于 U 的单属性直接是候选码，它们的超集全部排除。' : '没有任何单属性闭包等于 U，故不存在单属性候选码。'}</li>
        <li><strong>逐阶组合并做极小性过滤</strong>：按 2 个、3 个……组合未入选的属性，计算闭包等于 U 的组合，并剔除已包含已知候选码的组合（因为包含候选码的集合一定是非极小的超码）。</li>
      </ol>
      <p class="closure-conclusion is-pass">本组 F 的全部候选码（已用闭包与极小性算法程序核验）：<strong>${keys.length ? keys.map((k) => `{${k}}`).join('、') : '未在 5 元以内组合中找到'}</strong></p>
    </div>`
  }

  function render() {
    const preset = CLOSURE_PRESETS[state.presetIndex]
    const fds = state.customFds ?? preset.fds
    const start = preset.attrs.filter((a) => state.selected.has(a))
    container.querySelectorAll<HTMLButtonElement>('.closure-preset-btn').forEach((btn, i) => {
      btn.classList.toggle('active', i === state.presetIndex && !state.customFds)
    })
    container.querySelector<HTMLElement>('[data-role="fd-line"]')!.textContent =
      '{' + fdText(fds) + '}'
    if (
      state.customFds ||
      !container.querySelector<HTMLInputElement>('[data-role="custom-fd"]')!.value.trim()
    ) {
      container.querySelector<HTMLElement>('[data-role="error"]')!.textContent = ''
    }
    const attrWrap = container.querySelector<HTMLElement>('[data-role="attr-buttons"]')!
    attrWrap.innerHTML = ''
    preset.attrs.forEach((attr) => {
      const b = document.createElement('button')
      b.type = 'button'
      b.className = 'closure-attr-btn' + (state.selected.has(attr) ? ' selected' : '')
      b.dataset.attr = attr
      b.textContent = attr
      b.setAttribute('aria-pressed', String(state.selected.has(attr)))
      attrWrap.appendChild(b)
    })

    // Quick pick candidate shortcuts derived from actual key computation
    const keys = findMinimalKeys(preset.attrs, fds)
    const quickWrap = container.querySelector<HTMLElement>('[data-role="quick-picks"]')!
    const picks = Array.from(new Set([...keys.slice(0, 3), ...preset.attrs.slice(0, 2).join('')]))
      .filter(Boolean)
      .slice(0, 4)
    quickWrap.innerHTML =
      '<span>快捷选择：</span>' +
      picks
        .map(
          (p) =>
            `<button type="button" class="closure-quick-btn ${start.join('') === p ? 'active' : ''}" data-pick="${p}">${p}</button>`,
        )
        .join('')

    container.querySelector<HTMLElement>('[data-role="x-display"]')!.textContent = start.length
      ? start.join('')
      : '∅'

    const resultEl = container.querySelector<HTMLElement>('[data-role="result"]')!
    const proof = renderSingleProof(preset.attrs, fds, start)
    const allProof = state.showAllKeysProof ? renderAllKeysProof(preset.attrs, fds) : ''
    resultEl.innerHTML =
      proof + allProof + `<p class="closure-preset-note">${escapeHtml(preset.note)}</p>`
  }

  render()
}
