interface FlowNode {
  x: number
  y: number
  type: 'port' | 'delay' | 'sum' | 'junction' | 'block'
  label?: string
  labelY?: number
  color?: string
  w?: number
}

interface FlowBranch {
  from: string
  to: string
  label?: string
  dy?: number
  lx?: number
  ly?: number
  color?: string
}

interface FlowSpec {
  w: number
  h: number
  nodes: Record<string, FlowNode>
  branches: FlowBranch[]
}

const NS = 'http://www.w3.org/2000/svg'

function svgEl<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number>,
): SVGElementTagNameMap[K] {
  const el = document.createElementNS(NS, tag)
  for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, String(value))
  return el
}

function renderFlowGraph(container: HTMLElement, containerId: string, cfg: FlowSpec) {
  container.querySelectorAll('svg.flow-graph').forEach((el) => el.remove())
  const svg = svgEl('svg', {
    viewBox: `0 0 ${cfg.w} ${cfg.h}`,
    class: 'flow-graph',
    role: 'img',
  })
  svg.style.cssText = `width:100%;max-width:${cfg.w}px;display:block;margin:0 auto;`
  const defs = document.createElementNS(NS, 'defs')
  defs.innerHTML = `<marker id="ah-${containerId}" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><polygon points="0 0, 8 3, 0 6" fill="currentColor" opacity=".7"/></marker>`
  svg.appendChild(defs)

  for (const b of cfg.branches) {
    const n1 = cfg.nodes[b.from]
    const n2 = cfg.nodes[b.to]
    if (!n1 || !n2) continue
    const mx = (n1.x + n2.x) / 2
    const my = (n1.y + n2.y) / 2 + (b.dy ?? 0)
    const d = b.dy
      ? `M${n1.x},${n1.y} Q${mx},${my} ${n2.x},${n2.y}`
      : `M${n1.x},${n1.y} L${n2.x},${n2.y}`
    svg.appendChild(
      svgEl('path', {
        d,
        fill: 'none',
        stroke: 'currentColor',
        'stroke-opacity': '.5',
        'stroke-width': 1.5,
        'marker-end': `url(#ah-${containerId})`,
      }),
    )
    if (b.label) {
      const txt = svgEl('text', {
        x: mx + (b.lx ?? 0),
        y: (n1.y + n2.y) / 2 + (b.ly ?? 0) + (b.dy ? b.dy / 2 : 0),
        'text-anchor': 'middle',
        fill: b.color || '#0e7490',
        'font-size': 13,
        'font-weight': 600,
      })
      txt.textContent = b.label
      svg.appendChild(txt)
    }
  }

  for (const n of Object.values(cfg.nodes)) {
    if (n.type === 'port' || n.type === 'sum') {
      const isSum = n.type === 'sum'
      svg.appendChild(
        svgEl('circle', {
          cx: n.x,
          cy: n.y,
          r: isSum ? 14 : 14,
          fill: isSum ? 'var(--color-paper-2, #fff)' : n.color || '#0e7490',
          stroke: isSum ? '#d97706' : 'none',
          'stroke-width': 1.5,
        }),
      )
      const txt = svgEl('text', {
        x: n.x,
        y: n.y + (n.label ? (n.labelY ?? 30) : 5),
        'text-anchor': 'middle',
        fill: n.label && isSum ? '#d97706' : isSum ? '#d97706' : 'currentColor',
        'font-size': isSum ? 14 : 14,
        'font-weight': 600,
      })
      txt.textContent = isSum ? '+' : (n.label ?? '')
      svg.appendChild(txt)
    } else if (n.type === 'delay' || n.type === 'block') {
      const w = n.type === 'delay' ? 50 : (n.w ?? 60)
      const h = n.type === 'delay' ? 32 : 44
      svg.appendChild(
        svgEl('rect', {
          x: n.x - w / 2,
          y: n.y - h / 2,
          width: w,
          height: h,
          rx: 5,
          fill: 'var(--color-paper-2, #fff)',
          stroke: '#0e7490',
          'stroke-width': 1.5,
        }),
      )
      const lines = (n.label || 'z⁻¹').split('\n')
      lines.forEach((line, index) => {
        const txt = svgEl('text', {
          x: n.x,
          y: n.y + 5 - (lines.length - 1) * 8 + index * 16,
          'text-anchor': 'middle',
          fill: '#0e7490',
          'font-size': 13,
        })
        txt.textContent = line
        svg.appendChild(txt)
      })
    } else {
      svg.appendChild(svgEl('circle', { cx: n.x, cy: n.y, r: 4, fill: 'currentColor' }))
    }
  }
  container.appendChild(svg)
}

export function mountDspVisuals(root: HTMLElement): () => void {
  const trans = root.querySelector<HTMLElement>('#fir-trans')
  if (trans) {
    renderFlowGraph(trans, 'fir-trans', {
      w: 680,
      h: 200,
      nodes: {
        x: { x: 30, y: 80, type: 'port', label: 'x(n)' },
        d1: { x: 150, y: 80, type: 'delay' },
        d2: { x: 270, y: 80, type: 'delay' },
        d3: { x: 390, y: 80, type: 'delay' },
        d4: { x: 510, y: 80, type: 'delay' },
        j0: { x: 60, y: 80, type: 'junction' },
        j1: { x: 180, y: 80, type: 'junction' },
        j2: { x: 300, y: 80, type: 'junction' },
        j3: { x: 420, y: 80, type: 'junction' },
        j4: { x: 540, y: 80, type: 'junction' },
        s1: { x: 610, y: 80, type: 'sum' },
        y: { x: 660, y: 80, type: 'port', label: 'y(n)' },
      },
      branches: [
        { from: 'x', to: 'j0' },
        { from: 'j0', to: 'd1' },
        { from: 'd1', to: 'j1' },
        { from: 'j1', to: 'd2' },
        { from: 'd2', to: 'j2' },
        { from: 'j2', to: 'd3' },
        { from: 'd3', to: 'j3' },
        { from: 'j3', to: 'd4' },
        { from: 'd4', to: 'j4' },
        { from: 'j4', to: 's1', label: 'h(4)=1', ly: -8 },
        { from: 'j0', to: 's1', label: 'h(0)=1', dy: -50, lx: 20, ly: -8, color: '#0f766e' },
        { from: 'j1', to: 's1', label: 'h(1)=2', dy: -50, lx: 10, ly: -8, color: '#0f766e' },
        { from: 'j2', to: 's1', label: 'h(2)=3', dy: -50, ly: -8, color: '#0f766e' },
        { from: 'j3', to: 's1', label: 'h(3)=2', dy: -50, lx: -10, ly: -8, color: '#0f766e' },
        { from: 's1', to: 'y' },
      ],
    })
  }
  const lin = root.querySelector<HTMLElement>('#fir-linphase')
  if (lin) {
    renderFlowGraph(lin, 'fir-linphase', {
      w: 680,
      h: 230,
      nodes: {
        x: { x: 30, y: 100, type: 'port', label: 'x(n)' },
        d1: { x: 160, y: 100, type: 'delay' },
        d2: { x: 310, y: 100, type: 'delay' },
        j0: { x: 70, y: 100, type: 'junction' },
        j1: { x: 210, y: 100, type: 'junction' },
        j2: { x: 360, y: 100, type: 'junction' },
        s0: { x: 110, y: 40, type: 'sum' },
        s1: { x: 260, y: 40, type: 'sum' },
        s2: { x: 420, y: 40, type: 'sum' },
        m0: { x: 110, y: 20, type: 'junction' },
        m1: { x: 260, y: 20, type: 'junction' },
        m2: { x: 420, y: 20, type: 'junction' },
        s_out: { x: 540, y: 100, type: 'sum' },
        y: { x: 650, y: 100, type: 'port', label: 'y(n)' },
      },
      branches: [
        { from: 'x', to: 'j0' },
        { from: 'j0', to: 'd1' },
        { from: 'd1', to: 'j1' },
        { from: 'j1', to: 'd2' },
        { from: 'd2', to: 'j2' },
        { from: 'j0', to: 's0', dy: -30 },
        { from: 'j2', to: 's0', dy: -30, lx: 60 },
        { from: 's0', to: 'm0', label: '×h(0)=1', ly: -8, color: '#0f766e' },
        { from: 'j1', to: 's1', dy: -30 },
        { from: 'j1', to: 's1', lx: 10 },
        { from: 's1', to: 'm1', label: '×h(1)=2', ly: -8, color: '#0f766e' },
        { from: 'j2', to: 's2', label: 'h(2)=3', dy: -30, ly: -8, color: '#0f766e' },
        { from: 'm0', to: 's_out', dy: -35 },
        { from: 'm1', to: 's_out', dy: -35, lx: 20 },
        { from: 's2', to: 's_out', dy: -35, lx: -20 },
        { from: 's_out', to: 'y' },
      ],
    })
  }
  return () => undefined
}

function num(root: HTMLElement, id: string, fallback = 0): number {
  const el = root.querySelector<HTMLInputElement>(`#${id}`)
  const value = Number(el?.value)
  return Number.isFinite(value) ? value : fallback
}

function setValue(root: HTMLElement, id: string, value: string) {
  const el = root.querySelector<HTMLInputElement>(`#${id}`)
  if (el) el.value = value
}

function escapeCell(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function setHtml(root: HTMLElement, id: string, html: string) {
  const el = root.querySelector<HTMLElement>(`#${id}`)
  if (el) el.innerHTML = html
}

export function buildBankerTable(root: HTMLElement) {
  const rc = Math.min(10, Math.max(1, Math.round(num(root, 'bkResCount', 1))))
  const pc = Math.min(10, Math.max(1, Math.round(num(root, 'bkProcCount', 3))))
  const labels = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')
  const inputStyle =
    'width:52px;background:var(--color-paper-2);border:1px solid var(--color-rule);color:inherit;padding:5px;border-radius:6px;text-align:center;'
  let html =
    '<table><thead><tr><th rowspan="2">进程</th><th colspan="' +
    rc +
    '">已分配 P</th><th colspan="' +
    rc +
    '">最大需求 E</th><th colspan="' +
    rc +
    '">剩余需求 N</th></tr><tr>'
  for (let group = 0; group < 3; group++) {
    for (let i = 0; i < rc; i++) html += `<th>${labels[i]}</th>`
  }
  html += '</tr></thead><tbody>'
  for (let i = 0; i < pc; i++) {
    html += `<tr><td>P${i}</td>`
    for (let j = 0; j < rc; j++)
      html += `<td><input type="number" id="p_${i}_${j}" value="0" min="0" style="${inputStyle}"></td>`
    for (let j = 0; j < rc; j++)
      html += `<td><input type="number" id="e_${i}_${j}" value="0" min="0" style="${inputStyle}"></td>`
    for (let j = 0; j < rc; j++)
      html += `<td data-banker-n="${i}_${j}" style="color:#b45309;font-weight:600">0</td>`
    html += '</tr>'
  }
  html += '</tbody></table><div style="margin-top:12px"><label>可用资源向量 A：</label>'
  for (let i = 0; i < rc; i++)
    html += `<input type="number" id="avail_${i}" value="0" min="0" style="${inputStyle}margin:0 4px;">`
  html += '</div>'
  setHtml(root, 'bankerTables', html)

  let rq = '<div><label>请求向量：</label>'
  for (let i = 0; i < rc; i++)
    rq += `<input type="number" id="req_${i}" value="0" min="0" style="${inputStyle}margin:0 4px;">`
  rq += '</div>'
  setHtml(root, 'bankerReqGroup', rq)
}

function syncBankerNeeds(root: HTMLElement) {
  root.querySelectorAll<HTMLElement>('[data-banker-n]').forEach((cell) => {
    const [i, j] = (cell.dataset.bankerN ?? '').split('_')
    const need = Math.max(0, num(root, `e_${i}_${j}`) - num(root, `p_${i}_${j}`))
    cell.textContent = String(need)
  })
}

export function handleOsAction(root: HTMLElement, action: string): boolean {
  switch (action) {
    case 'addSchedRow': {
      const tbody = root.querySelector<HTMLTableSectionElement>('#schedTable tbody')
      if (tbody) {
        const row = tbody.insertRow()
        row.innerHTML = `<td><input value="JOB${tbody.rows.length}" size="6"></td><td><input type="number" value="0" min="0" size="4"></td><td><input type="number" value="10" min="1" size="4"></td><td><button type="button" class="btn-secondary btn" data-os-remove-row="1">删</button></td>`
      }
      return true
    }
    case 'loadSchedExample': {
      const tbody = root.querySelector<HTMLTableSectionElement>('#schedTable tbody')
      if (!tbody) return true
      tbody.innerHTML = ''
      for (const [name, arrival, burst] of [
        ['JOB1', 0, 120],
        ['JOB2', 50, 50],
        ['JOB3', 60, 10],
        ['JOB4', 110, 20],
      ]) {
        const row = tbody.insertRow()
        row.innerHTML = `<td><input value="${name}" size="6"></td><td><input type="number" value="${arrival}" min="0" size="4"></td><td><input type="number" value="${burst}" min="1" size="4"></td><td><button type="button" class="btn-secondary btn" data-os-remove-row="1">删</button></td>`
      }
      return true
    }
    case 'calcScheduling': {
      const rows = [...root.querySelectorAll<HTMLTableRowElement>('#schedTable tbody tr')]
      const jobs = rows
        .map((row) => {
          const inputs = row.querySelectorAll('input')
          return {
            name: inputs[0]?.value || '?',
            arrival: Number(inputs[1]?.value) || 0,
            burst: Math.max(1, Number(inputs[2]?.value) || 1),
          }
        })
        .filter((j) => j.burst > 0)
      if (!jobs.length) return true
      const runFcfs = (list: typeof jobs) => {
        let time = 0
        return [...list]
          .sort((a, b) => a.arrival - b.arrival)
          .map((j) => {
            time = Math.max(time, j.arrival)
            const start = time
            time += j.burst
            return { ...j, start, end: time, turn: time - j.arrival }
          })
      }
      const runSjf = (list: typeof jobs) => {
        const rem = [...list].map((j) => ({ ...j }))
        const out: ((typeof jobs)[number] & { start: number; end: number; turn: number })[] = []
        let time = 0
        while (rem.length) {
          const ready = rem.filter((j) => j.arrival <= time)
          const pick = (ready.length ? ready : rem).sort(
            (a, b) => a.burst - b.burst || a.arrival - b.arrival,
          )[0]
          if (!pick) break
          time = Math.max(time, pick.arrival)
          const start = time
          time += pick.burst
          out.push({ ...pick, start, end: time, turn: time - pick.arrival })
          rem.splice(rem.indexOf(pick), 1)
        }
        return out
      }
      const renderTable = (title: string, res: ReturnType<typeof runFcfs>) => {
        const avgTurn = res.reduce((s, r) => s + r.turn, 0) / res.length
        const avgW = res.reduce((s, r) => s + r.turn / r.burst, 0) / res.length
        let h = `<h4>${title}</h4><div class="review-table-scroll"><table><thead><tr><th>任务</th><th>到达</th><th>运行</th><th>开始</th><th>完成</th><th>周转</th><th>带权周转</th></tr></thead><tbody>`
        for (const r of res)
          h += `<tr><td>${escapeCell(r.name)}</td><td>${r.arrival}</td><td>${r.burst}</td><td>${r.start}</td><td>${r.end}</td><td>${r.turn}</td><td>${(r.turn / r.burst).toFixed(2)}</td></tr>`
        h += `<tr><td colspan="5"><strong>平均</strong></td><td><strong>${avgTurn.toFixed(2)}</strong></td><td><strong>${avgW.toFixed(3)}</strong></td></tr></tbody></table></div>`
        return h
      }
      setHtml(
        root,
        'schedResult',
        '<h4>调度算法对比结果</h4>' +
          renderTable('FCFS 先来先服务', runFcfs(jobs)) +
          renderTable('SJF 最短作业优先', runSjf(jobs)),
      )
      return true
    }
    case 'loadPageExample':
      setValue(root, 'pgFrames', '3')
      setValue(root, 'pgSeq', '4,3,2,1,4,3,5,4,3,2,1,5')
      return true
    case 'runPageReplace': {
      const frames = Math.max(1, Math.round(num(root, 'pgFrames', 3)))
      const seq = (root.querySelector<HTMLInputElement>('#pgSeq')?.value ?? '')
        .split(',')
        .map((s) => Number(s.trim()))
        .filter((n) => Number.isFinite(n))
      if (!seq.length) return true
      const run = (mode: 'OPT' | 'FIFO' | 'LRU') => {
        const mem: number[] = []
        const queue: number[] = []
        let faults = 0
        const log: { page: number; mem: number[]; fault: boolean }[] = []
        seq.forEach((page, i) => {
          const hit = mem.includes(page)
          if (hit) {
            if (mode === 'LRU') {
              mem.splice(mem.indexOf(page), 1)
              mem.push(page)
            }
            log.push({ page, mem: [...mem], fault: false })
            return
          }
          faults++
          if (mem.length < frames) {
            mem.push(page)
            if (mode === 'FIFO') queue.push(page)
          } else if (mode === 'FIFO') {
            const out = queue.shift()
            const idx = mem.indexOf(out as number)
            mem[idx] = page
            queue.push(page)
          } else if (mode === 'LRU') {
            mem.shift()
            mem.push(page)
          } else {
            let farthest = -1
            let replaceIdx = 0
            mem.forEach((p, j) => {
              const next = seq.indexOf(p, i + 1)
              const dist = next === -1 ? Infinity : next
              if (dist > farthest) {
                farthest = dist
                replaceIdx = j
              }
            })
            mem[replaceIdx] = page
          }
          log.push({ page, mem: [...mem], fault: true })
        })
        return { faults, log }
      }
      let html = '<h4>页面置换算法对比</h4>'
      for (const mode of ['OPT', 'FIFO', 'LRU'] as const) {
        const res = run(mode)
        html += `<h4>${mode}</h4><p>缺页次数：<strong>${res.faults}</strong> / ${seq.length}（${((res.faults / seq.length) * 100).toFixed(1)}%）</p>`
        html += '<div class="review-table-scroll"><table><thead><tr><th>步骤</th>'
        for (let f = 0; f < frames; f++) html += `<th>页框${f + 1}</th>`
        html += '<th>访问页</th><th>结果</th></tr></thead><tbody>'
        res.log.forEach((entry, i) => {
          html += `<tr><td>${i + 1}</td>`
          for (let f = 0; f < frames; f++) html += `<td>${entry.mem[f] ?? '—'}</td>`
          html += `<td>${entry.page}</td><td>${entry.fault ? '缺页' : '命中'}</td></tr>`
        })
        html += '</tbody></table></div>'
      }
      setHtml(root, 'pageResult', html)
      return true
    }
    case 'loadBankerExample': {
      setValue(root, 'bkResCount', '1')
      setValue(root, 'bkProcCount', '3')
      setValue(root, 'bkReqProc', 'P0')
      buildBankerTable(root)
      ;[
        [25, 70],
        [40, 60],
        [45, 60],
      ].forEach(([p, e], i) => {
        setValue(root, `p_${i}_0`, String(p))
        setValue(root, `e_${i}_0`, String(e))
      })
      syncBankerNeeds(root)
      setValue(root, 'avail_0', '40')
      setValue(root, 'req_0', '25')
      return true
    }
    case 'runBanker': {
      const rc = Math.max(1, Math.round(num(root, 'bkResCount', 1)))
      const pc = Math.max(1, Math.round(num(root, 'bkProcCount', 3)))
      const reqProc = (root.querySelector<HTMLInputElement>('#bkReqProc')?.value ?? 'P0').trim()
      const pi = Number(reqProc.replace(/^P/i, ''))
      const out = (html: string) => setHtml(root, 'bankerResult', `<h4>银行家算法检查</h4>${html}`)
      if (!Number.isInteger(pi) || pi < 0 || pi >= pc) {
        out(`<p>进程 ${escapeCell(reqProc)} 不存在，请检查进程编号。</p>`)
        return true
      }
      const alloc = Array.from({ length: pc }, (_, i) =>
        Array.from({ length: rc }, (_, j) => num(root, `p_${i}_${j}`)),
      )
      const maxm = Array.from({ length: pc }, (_, i) =>
        Array.from({ length: rc }, (_, j) => num(root, `e_${i}_${j}`)),
      )
      const need = maxm.map((row, i) => row.map((v, j) => v - alloc[i][j]))
      const avail = Array.from({ length: rc }, (_, j) => num(root, `avail_${j}`))
      const req = Array.from({ length: rc }, (_, j) => num(root, `req_${j}`))
      for (let j = 0; j < rc; j++) {
        if (req[j] > need[pi][j]) {
          out(
            `<p>请求超过剩余需求：第 ${j + 1} 类资源请求 ${req[j]} > 尚需 ${need[pi][j]}，应拒绝（出错）。</p>`,
          )
          return true
        }
        if (req[j] > avail[j]) {
          out(
            `<p>可用资源不足：第 ${j + 1} 类资源请求 ${req[j]} > 可用 ${avail[j]}，进程 ${escapeCell(reqProc)} 必须阻塞等待。</p>`,
          )
          return true
        }
      }
      const avail2 = avail.map((v, j) => v - req[j])
      const alloc2 = alloc.map((r, i) => r.map((v, j) => (i === pi ? v + req[j] : v)))
      const need2 = need.map((r, i) => r.map((v, j) => (i === pi ? v - req[j] : v)))
      const work = [...avail2]
      const finish = Array(pc).fill(false)
      const safe: string[] = []
      let progressed = true
      while (progressed) {
        progressed = false
        for (let i = 0; i < pc; i++) {
          if (finish[i] || need2[i].some((v, j) => v > work[j])) continue
          need2[i].forEach((_, j) => (work[j] += alloc2[i][j]))
          finish[i] = true
          safe.push(`P${i}`)
          progressed = true
        }
      }
      if (finish.every(Boolean)) {
        out(
          `<p><strong>安全状态！</strong>安全序列：${safe.join(' → ')}。可以按此请求分配给 ${escapeCell(reqProc)}。</p>`,
        )
      } else {
        out(
          `<p><strong>不安全状态！</strong>无法找到安全序列，应拒绝 ${escapeCell(reqProc)} 的本次请求。</p>`,
        )
      }
      return true
    }
    case 'loadDiskExample':
      setValue(root, 'dkTotal', '200')
      setValue(root, 'dkCurrent', '143')
      setValue(root, 'dkQueue', '86,147,91,177,94,150,102,175,130')
      setValue(root, 'dkDir', 'up')
      return true
    case 'runDiskSched': {
      const total = Math.max(2, num(root, 'dkTotal', 200))
      const cur = num(root, 'dkCurrent', 143)
      const queue = (root.querySelector<HTMLInputElement>('#dkQueue')?.value ?? '')
        .split(',')
        .map((s) => Number(s.trim()))
        .filter((n) => Number.isFinite(n))
      const dir = root.querySelector<HTMLInputElement>('#dkDir')?.value ?? 'up'
      if (!queue.length) return true
      const measure = (path: number[]) =>
        path.reduce((sum, p, i) => (i === 0 ? 0 : sum + Math.abs(p - path[i - 1])), 0)
      const fcfs = [cur, ...queue]
      const sstf = (() => {
        const rem = [...queue]
        const path = [cur]
        let pos = cur
        while (rem.length) {
          rem.sort((a, b) => Math.abs(a - pos) - Math.abs(b - pos))
          pos = rem.shift() as number
          path.push(pos)
        }
        return path
      })()
      const build = (mode: 'SCAN' | 'LOOK' | 'C-SCAN') => {
        const left = queue.filter((x) => x < cur).sort((a, b) => b - a)
        const right = queue.filter((x) => x >= cur).sort((a, b) => a - b)
        const path = [cur]
        if (mode === 'C-SCAN') {
          path.push(...right)
          if (left.length) path.push(total - 1, 0, ...[...left].reverse())
        } else if (dir === 'up') {
          path.push(...right)
          if (mode === 'SCAN' && left.length) path.push(total - 1)
          path.push(...left)
        } else {
          path.push(...left)
          if (mode === 'SCAN' && right.length) path.push(0)
          path.push(...right)
        }
        return path
      }
      const algos = [
        ['FCFS 先来先服务', fcfs],
        ['SSTF 最短寻道优先', sstf],
        ['LOOK 电梯调度', build('LOOK')],
        ['SCAN 扫描算法', build('SCAN')],
        ['C-SCAN 单向扫描', build('C-SCAN')],
      ] as const
      let html =
        '<h4>磁盘调度算法对比</h4><div class="review-table-scroll"><table><thead><tr><th>算法</th><th>磁头移动路径</th><th>总移动磁道数</th></tr></thead><tbody>'
      for (const [name, path] of algos)
        html += `<tr><td>${name}</td><td>${path.join(' → ')}</td><td><strong>${measure(path)}</strong></td></tr>`
      setHtml(root, 'diskResult', html + '</tbody></table></div>')
      return true
    }
    default:
      return false
  }
}
