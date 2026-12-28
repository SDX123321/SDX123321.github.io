import locators from '../data/software-engineering-locators.json'
import { exampleForWord } from '../data/vocabExamples'

const VOCAB: Record<string, string> = {
  intangible: '无形的',
  'one-off': '一次性的（非重复生产）',
  deliverables: '交付物',
  sustainability: '可持续性',
  heterogeneity: '异构性',
  dependability: '可信性/可靠性',
  acceptability: '可接受性（易用且合用）',
  maintainability: '可维护性',
  'safety-critical': '安全关键型',
  'mission-critical': '任务关键型',
  'business-critical': '业务关键型',
  stakeholders: '利益相关者',
  elicitation: '需求获取/引出',
  ambiguity: '歧义',
  traceability: '可追溯性',
  feasibility: '可行性',
  negotiation: '协商',
  validation: '确认（做对的产品）',
  verification: '验证（把产品做对）',
  inspections: '静态审查',
  refactoring: '重构（不改外部行为改结构）',
  iterative: '迭代的',
  incremental: '增量的（逐步交付可用部分）',
  backlog: '待办事项列表',
  sprint: '迭代冲刺（固定周期）',
  'co-located': '同地办公的',
  cohesive: '内聚的/有凝聚力的',
  devolving: '下放（决策权）',
  censure: '问责/批评',
  contingency: '应急（预案）',
  minimisation: '最小化',
  avoidance: '规避（风险）',
  mitigation: '缓解措施',
  generic: '通用的',
  customized: '定制的',
  reusability: '可复用性',
  prototyping: '原型法',
  evolutionary: '演化式的',
  'throw-away': '抛弃式的',
  rework: '返工',
  maturity: '成熟度',
  interleaved: '交错进行的（非严格先后）',
  predictability: '可预测性',
  predictable: '可预测的',
  obsolete: '过时的/淘汰的',
  legacy: '遗留的（旧系统）',
  servicing: '维护性服务（被动应对）',
  reengineering: '再工程（系统性翻新）',
  're-architecting': '架构重构',
  obsolescence: '陈旧过时',
  coupling: '耦合（模块间依赖）',
  cohesion: '内聚（模块内相关度）',
  encapsulation: '封装',
  inheritance: '继承',
  polymorphism: '多态',
  multiplicity: '多重性（如 1..*）',
  generalization: '泛化（继承）',
  specialization: '特化',
  aggregation: '聚合（空心菱形）',
  composition: '组合（实心菱形，强生命周期）',
  association: '关联',
  role: '角色（关联端职责）',
  interface: '接口（不暴露内部实现）',
  granularity: '粒度',
  decomposition: '分解',
  abstraction: '抽象',
  catalogue: '目录/目录库',
  taxonomy: '分类体系',
  authenticity: '真实性/身份可信',
  availability: '可用性（随时可用比例）',
  reliability: '可靠性（不出错概率）',
  resilience: '韧性/容错恢复力',
  robustness: '健壮性',
  intruder: '入侵者',
  corrupt: '破坏/损坏',
  audit: '审计追踪',
  redress: '救济/申诉纠正渠道',
  oversight: '监督',
  proportionality: '比例原则（手段适度不过度）',
  necessity: '必要性',
  confidentiality: '保密性',
  competence: '胜任能力/专业资质',
  intellectual: '知识产权（intellectual property）',
  reciprocal: '互惠的（GPL 传染性约束）',
  permissive: '宽松型许可证（如 BSD/MIT）',
  warranty: '担保/质量保证',
  liability: '法律责任',
  derivative: '衍生（作品）',
  clause: '条款',
  stipulate: '明确规定',
  imperative: '强制的/必须的',
  contention: '争用/冲突',
  bottleneck: '瓶颈',
  latency: '延迟',
  throughput: '吞吐量',
  scenarios: '场景',
  consistency: '一致性（团队讨论语境中意为公平一致地对待成员）',
  respect: '尊重',
  inclusion: '包容',
  honesty: '诚实',
  salience: '显著性/重要性',
  estimation: '估算',
  'stand-alone': '独立运行（单机）的',
  interoperability: '互操作性',
  extensibility: '可扩展性',
  portability: '可移植性',
  correctness: '正确性',
  completeness: '完备性（无遗漏）',
  unambiguous: '无歧义的',
  verifiable: '可验证的',
  stimulus: '输入刺激（外部触发）',
  response: '响应',
  precondition: '前置条件',
  postcondition: '后置条件',
  invariant: '不变式',
  classifier: '分类器/类型',
  concurrency: '并发',
  sequential: '顺序的',
  static: '静态的',
  dynamic: '动态的',
  perspective: '视角',
  consistently: '一致地',
  justified: '有正当理由的',
  'trade-off': '权衡取舍',
  dominant: '主导的',
  hierarchical: '分层的（上下级）',
  orchestration: '编排',
  mediator: '中介者',
  proxy: '代理',
  facade: '外观（统一入口）',
  adapter: '适配器（转换接口）',
  repository: '仓库（集中共享数据）',
  interpretation: '解释执行',
  compilation: '编译',
  lexical: '词法的',
  syntax: '语法',
  semantic: '语义的',
  predicate: '谓词/条件断言',
  assertion: '断言',
  equivalence: '等价类（同类测试输入集合）',
  partition: '划分',
  partitioning: '分区',
  coverage: '覆盖率',
  path: '路径',
  branch: '分支',
  statement: '语句',
  defect: '缺陷（内部问题）',
  failure: '失效（外部表现不符）',
  fault: '故障/错误根因',
  bug: '程序错误',
  hazard: '危险源',
  rollout: '发布/推广部署',
  cutover: '切换上线',
  pilot: '试点运行',
  'roll-back': '回滚',
  baseline: '基线（稳定参照版本）',
  configuration: '配置',
  versioning: '版本管理',
  codeline: '代码线',
  branching: '分支策略',
  merge: '合并代码',
  vendor: '供应商/厂商',
  outsourcing: '外包',
  bid: '投标报价',
  contractor: '承包方',
  client: '客户方',
  emergent: '涌现的（整体大于局部之和）',
  unforeseen: '未预见到的',
  urgent: '紧急的',
  complexity: '复杂度',
  scale: '规模',
  trust: '信任',
  accountability: '问责性',
  litigation: '诉讼',
  insider: '内部人员',
  negligence: '疏忽',
  malicious: '恶意的',
  tampering: '篡改',
  counterfeit: '伪造',
  terrorism: '恐怖主义',
  privacy: '隐私',
  confidential: '机密的',
  competent: '胜任的',
}

const KEY_PHRASES: string[] = [
  'Public interest comes before a narrow employer or customer interest',
  'availability of reusable systems',
  'over comprehensive documentation',
  'integration and configuration',
  'individuals and interactions',
  'professional responsibility',
  'non-functional requirements',
  'software project management',
  'requirements specification',
  'over contract negotiation',
  'over processes and tools',
  'requirements engineering',
  'requirements elicitation',
  'structured specification',
  'equivalence partitioning',
  'incremental development',
  'test-driven development',
  'functional requirements',
  'requirements validation',
  'requirements management',
  'repository architecture',
  'boundary value analysis',
  'minimisation strategies',
  'customer collaboration',
  'continuous integration',
  'equivalence partitions',
  'corrective maintenance',
  'perfective maintenance',
  'preventive maintenance',
  'professional judgment',
  'requirement stability',
  'over following a plan',
  'state machine diagram',
  'architectural pattern',
  'model-view-controller',
  'incremental delivery',
  'responding to change',
  'layered architecture',
  'software maintenance',
  'adaptive maintenance',
  'avoidance strategies',
  'professional ethics',
  'Change anticipation',
  'system requirements',
  'architectural style',
  'performance testing',
  'risk identification',
  'safety criticality',
  'coping with change',
  'structured English',
  'structural testing',
  'acceptance testing',
  'software evolution',
  'hierarchy of needs',
  'self-actualization',
  'variable processes',
  'data minimisation',
  'user requirements',
  'black-box testing',
  'white-box testing',
  'interface testing',
  'contingency plans',
  'people management',
  'informed consent',
  'mission-critical',
  'Change tolerance',
  'process maturity',
  'working software',
  'pair programming',
  'sequence diagram',
  'activity diagram',
  'development view',
  'project schedule',
  'Public interest',
  'confidentiality',
  'least privilege',
  'safety-critical',
  'Waterfall model',
  'Agile manifesto',
  'product backlog',
  'system boundary',
  'context diagram',
  'pipe-and-filter',
  'pipe and filter',
  'component reuse',
  'boundary values',
  'release testing',
  'risk management',
  'risk monitoring',
  'intrinsic risks',
  'early feedback',
  'predictability',
  'cost of change',
  'reuse-oriented',
  'risk reduction',
  'technical debt',
  'sprint backlog',
  'generalization',
  '4+1 view model',
  'software reuse',
  'system testing',
  'stress testing',
  'legacy systems',
  're-engineering',
  'business value',
  'system quality',
  'product owner',
  'verifiability',
  'postcondition',
  'class diagram',
  'client-server',
  'client–server',
  'physical view',
  'field testing',
  'alpha testing',
  'reengineering',
  'risk analysis',
  'risk planning',
  'business risk',
  'physiological',
  'user stories',
  'scrum master',
  'completeness',
  'traceability',
  'precondition',
  'multiplicity',
  'logical view',
  'process view',
  'unit testing',
  'user testing',
  'beta testing',
  'verification',
  'project risk',
  'product risk',
  'social needs',
  'safety needs',
  'deliverables',
  'plan-driven',
  'refactoring',
  'daily scrum',
  'consistency',
  'unambiguous',
  'aggregation',
  'composition',
  'open source',
  'open-source',
  'self-esteem',
  'user story',
  'validation',
  'intangible',
  'milestones',
  'waterfall',
  'invariant',
  'inclusion',
  'reusable',
  'use case',
  'cohesive',
  'licence',
  'license',
  'respect',
  'honesty',
  'one-off',
  'sprint',
  'actors',
  'Maslow',
  'load',
  'MVC',
  'GPL',
  'BSD',
]

/**
 * Explains WHY each worked card's answer structure earns marks, replacing mechanical
 * "write this on the page margin" instructions with exam-grading reasoning.
 */
const REASONING_OVERRIDES: Record<number, string> = {
  0: '<strong>阅卷逻辑：</strong>伦理讨论题的核心冲突是「反恐/公共安全利益」与「公民隐私权」的冲突。阅卷人看两点：① 是否把 ACM/IEEE 职业准则的 PUBLIC（公共利益优先）放在雇主/客户利益之上；② 有没有给出可执行的限制条件（必要性 necessity、比例性 proportionality、独立监督 oversight、申诉纠正 redress）而不是一味支持或一味反对。<br><strong>得分链</strong>：承认安全必要性 → 指出公民信任受损风险 → 用 PUBLIC 条款定优先级 → 附条件（最小化收集 + 透明审计）→ 给出工程师可拒绝隐瞒风险的结论。',
  1: '<strong>阅卷逻辑：</strong>过程模型选型题从来不是背定义，而是考「系统特性 → 过程模型 → 该模型代价」的因果链。每个场景都必须先点出决定模型的一个硬约束（安全关键性、需求稳定性、现成产品可用性、反馈频率），再写出选它的理由和它带来的短板（如瀑布变更贵、增量配置管理难）。只写模型名只得一半分。',
  2: '<p>题号边界提醒：以下前 3 小题对应<strong>教材 P179–180</strong> 的习题 6.6–6.8；课件把教材 6.5、6.9 改编成了其它场景，写答题出处时不要混淆教材原题与课件自编题。</p><strong>阅卷逻辑：</strong>架构题答「模式名称 + 组件与连接 + 数据/控制流 + 选型理由 + 代价」五步。先写系统最硬的两个约束（如音乐商城的远程并发访问、自然语言转 SQL 的多阶段顺序变换），说明为什么主模式选 client–server / pipe-and-filter，再用辅助模式补分层或数据仓库；切忌只画几个通用方框却不说连接里传什么数据。',
  3: '<strong>阅卷逻辑：</strong>OO 设计五活动（context & interaction → architecture → identify objects → design models → specify interfaces）本身就是评分点列表，按顺序写全就有骨架分。区分 context model（静态：周边有哪些外部系统）与 interaction model（动态：运行时谁给谁发消息）要用「时态/结构」一词点破；对象识别三法要各配一个例子。',
  4: '<strong>阅卷逻辑：</strong>问「软件项目管理为什么不同于传统工程」，必须落到三个根本属性：intangible（进度看不见摸不着）、one-off（缺乏可复用历史经验）、variable process（方法随团队而变）。风险题按「分类(project/product/business) → 过程(识别-分析-计划-监控) → 三种应对策略(avoid/minimise/contingency)」展开，避免把技术风险只写成「代码写错」。',
  5: '<strong>阅卷逻辑：</strong>Maslow 模型要答出「层次由低到高 + 局限性（个体间层级顺序不固定、同一时期多种需求并存）」；XP 团队授权讨论要辩证：自主权提升积极性，但程序员天然重技术轻业务、重短期轻长期，缺少商业全局视角与绩效问责机制，所以仍需管理层提供战略约束。团队因素四个词各配一个具体管理动作才有说服力。',
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function escapeAttr(s: string): string {
  return escapeHtml(s).replace(/'/g, '&#39;')
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?$^{}()|[\]\\]/g, '\\$&')
}

/**
 * Walks text nodes inside an element (skipping existing marks/code) and wraps
 * important exam phrases and unfamiliar vocabulary without touching HTML tags.
 */
export function annotateEnglishText(root: HTMLElement): void {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement
      if (!parent) return NodeFilter.FILTER_REJECT
      if (
        parent.closest(
          'code, pre, mark, .se-term-gloss, .se-key-phrase, .sr-only, button, script, style',
        )
      ) {
        return NodeFilter.FILTER_REJECT
      }
      const text = node.nodeValue ?? ''
      const latin = (text.match(/[A-Za-z]/g) ?? []).length
      return latin >= 14 ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT
    },
  })

  const textNodes: Text[] = []
  while (walker.nextNode()) textNodes.push(walker.currentNode as Text)

  const dict = getEnglishLexicon()

  for (const textNode of textNodes) {
    const original = textNode.nodeValue ?? ''
    if (original.length < 14) continue
    const replacements = scanEnglishReplacements(original, dict)

    if (!replacements.length) continue
    replacements.sort((a, b) => a.start - b.start)
    const holder = document.createElement('span')
    let cursor = 0
    for (const r of replacements) {
      holder.appendChild(document.createTextNode(original.slice(cursor, r.start)))
      holder.insertAdjacentHTML('beforeend', r.html)
      cursor = r.end
    }
    holder.appendChild(document.createTextNode(original.slice(cursor)))
    textNode.parentNode?.replaceChild(holder, textNode)
  }
}

const vocabKeyByGloss = new Map<string, string>(Object.entries(VOCAB).map(([k, v]) => [v, k]))

interface LexiconEntry {
  kind: 'phrase' | 'word'
  gloss?: string
}

interface Lexicon {
  entries: Map<string, LexiconEntry>
  maxWords: number
  byFirstWord: Set<string>
}

let lexiconCache: Lexicon | undefined

function normalizePhraseKey(text: string): string {
  return text.toLowerCase().replace(/[–—]/g, '-').replace(/\s+/g, ' ').trim()
}

function getEnglishLexicon(): Lexicon {
  if (lexiconCache) return lexiconCache
  const entries = new Map<string, LexiconEntry>()
  let maxWords = 1
  const byFirstWord = new Set<string>()

  for (const phrase of KEY_PHRASES) {
    const key = normalizePhraseKey(phrase)
    if (!entries.has(key)) {
      entries.set(key, { kind: 'phrase' })
      const count = key.split(' ').length
      if (count > maxWords) maxWords = count
      byFirstWord.add(key.split(' ')[0])
    }
  }
  for (const [word, gloss] of Object.entries(VOCAB)) {
    const key = normalizePhraseKey(word)
    if (!entries.has(key)) {
      entries.set(key, { kind: 'word', gloss })
      byFirstWord.add(key)
    }
  }

  lexiconCache = { entries, maxWords, byFirstWord }
  return lexiconCache
}

const WORD_TOKEN_RE = /[A-Za-z]+(?:['-][A-Za-z]+)*|[^\w\s]|\s+/g
const BOUNDARY_PUNCT = new Set([
  ',',
  '.',
  ';',
  ':',
  '!',
  '?',
  '(',
  ')',
  '[',
  ']',
  '"',
  '“',
  '”',
  '—',
  '–',
])

function scanEnglishReplacements(
  original: string,
  dict: Lexicon,
): { start: number; end: number; html: string }[] {
  // Tokenize into words + whitespace positions (prevents regex backtracking over long paragraphs)
  const tokens: { text: string; lower: string; start: number; end: number; isWord: boolean }[] = []
  WORD_TOKEN_RE.lastIndex = 0
  let m: RegExpExecArray | null
  while ((m = WORD_TOKEN_RE.exec(original))) {
    const text = m[0]
    const isWord = /[A-Za-z]/.test(text[0]) && !BOUNDARY_PUNCT.has(text)
    tokens.push({
      text,
      lower: normalizePhraseKey(text),
      start: m.index,
      end: m.index + text.length,
      isWord,
    })
  }

  const replacements: { start: number; end: number; html: string }[] = []
  let vocabCount = 0

  // Only iterate positions that begin an ASCII word
  for (let i = 0; i < tokens.length; i++) {
    if (!tokens[i].isWord || !dict.byFirstWord.has(tokens[i].lower)) continue
    let matched: { start: number; end: number; html: string } | null = null

    // Longest phrase first (up to dict.maxWords words)
    let phraseKey = ''
    let lastWordIndex = -1
    for (let j = i, words = 0; j < tokens.length && words < dict.maxWords; j++) {
      const t = tokens[j]
      if (t.isWord) {
        phraseKey = phraseKey ? `${phraseKey} ${t.lower}` : t.lower
        words++
        lastWordIndex = j
        if (words > 1) {
          const entry = dict.entries.get(phraseKey)
          if (entry?.kind === 'phrase') {
            matched = {
              start: tokens[i].start,
              end: t.end,
              html: `<mark class="se-key-phrase">${escapeHtml(original.slice(tokens[i].start, t.end))}</mark>`,
            }
          }
        }
      } else if (t.text.trim() === '') {
        if (j === tokens.length - 1 || !tokens[j + 1].isWord) break
      } else {
        // Hyphens/dashes or punctuation between words break a plain phrase match
        break
      }
    }
    void lastWordIndex

    if (!matched && vocabCount < 3) {
      const single = dict.entries.get(tokens[i].lower)
      const pluralBase = dict.entries.get(tokens[i].lower.replace(/(?:es|s)$/, ''))
      const entry =
        single?.kind === 'word'
          ? single
          : tokens[i].lower.endsWith('es') &&
              dict.entries.get(tokens[i].lower.slice(0, -2))?.kind === 'word'
            ? dict.entries.get(tokens[i].lower.slice(0, -2))
            : pluralBase?.kind === 'word'
              ? pluralBase
              : undefined
      if (entry?.gloss) {
        vocabCount++
        const matchedKey =
          tokens[i].lower in VOCAB
            ? tokens[i].lower
            : vocabKeyByGloss.get(entry.gloss) || tokens[i].lower
        const example = exampleForWord(matchedKey) || exampleForWord(tokens[i].text)
        const fullTip = example ? `${entry.gloss}｜例：${example}` : entry.gloss
        matched = {
          start: tokens[i].start,
          end: tokens[i].end,
          html: `<span class="se-term-gloss" tabindex="0" data-gloss="${escapeAttr(fullTip)}" title="${escapeAttr(fullTip)}">${escapeHtml(tokens[i].text)}</span>`,
        }
      }
    }

    if (matched) {
      replacements.push(matched)
      while (i < tokens.length && tokens[i].start < matched.end) i++
      i--
    }
  }

  return replacements
}

const LOCATOR_LIST: string[] = Object.keys(locators)
  .sort((a, b) => Number(a) - Number(b))
  .map((k) => (locators as unknown as Record<string, string>)[k])

export function enhanceSoftwareEngineeringHtml(html: string): string {
  if (typeof DOMParser === 'undefined') return html
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const cards = Array.from(doc.querySelectorAll<HTMLElement>('.se-book-card'))

  cards.forEach((card, index) => {
    const locText = LOCATOR_LIST[index]
    const pageStrip = card.querySelector<HTMLElement>('.se-page-strip')
    if (locText && pageStrip && !card.querySelector('.se-locator-bar')) {
      const bar = doc.createElement('p')
      bar.className = 'se-locator-bar'
      bar.textContent = `纸质书定位：${locText}`
      pageStrip.after(bar)
    }

    // Remove the small toggle-only annotation label icon text if present
    card.querySelectorAll<HTMLLabelElement>('label.se-toggle').forEach((label) => {
      label.setAttribute('aria-label', '切换标注与原文显示')
    })

    const note = card.querySelector<HTMLElement>('.se-margin-note')
    if (note) {
      note.innerHTML = REASONING_OVERRIDES[index] ?? upgradeGenericNote(note)
    }

    const copyLine = card.querySelector<HTMLElement>('.se-copy-line')
    if (copyLine) {
      copyLine.innerHTML = copyLine.innerHTML.replace(
        /<strong>\s*抄到书边[:：]\s*<\/strong>\s*/i,
        '<strong>核心术语链</strong> ',
      )
      copyLine.innerHTML = copyLine.innerHTML.replace(/抄到书边/g, '核心术语链')
      // Append 2-3 contextual glosses for key words found in the copy line
      const raw = copyLine.textContent ?? ''
      const glosses: string[] = []
      const richItems: string[] = []
      for (const [w, zh] of Object.entries(VOCAB)) {
        const re = new RegExp('\\b' + escapeRegExp(w) + '\\b', 'i')
        if (re.test(raw) && !glosses.some((g) => g.includes(zh))) {
          const firstEn =
            raw.match(new RegExp('\\b' + escapeRegExp(w) + '[a-z]*\\b', 'i'))?.[0] ?? w
          glosses.push(`${firstEn} = ${zh}`)
          const example = exampleForWord(w)
          richItems.push(
            `<span class="eds-vocab-item"><strong>${escapeHtml(firstEn)}</strong><span class="eds-vocab-zh">${escapeHtml(zh)}</span>${example ? `<span class="eds-vocab-ex">例：${escapeHtml(example)}</span>` : ''}</span>`,
          )
          if (glosses.length >= 3) break
        }
      }
      if (glosses.length) {
        const tip = doc.createElement('div')
        tip.className = 'se-vocab-inline eds-vocab-block'
        tip.innerHTML = `<span class="eds-vocab-lead">术语与例子</span>` + richItems.join('')
        copyLine.after(tip)
      }
    }

    // Annotate long English paragraphs
    card
      .querySelectorAll<HTMLElement>('.se-book-text p, .se-exam-answer p, .se-margin-note p')
      .forEach((p) => {
        annotateEnglishText(p)
      })
  })

  return doc.body.innerHTML
}

function upgradeGenericNote(note: HTMLElement): string {
  const rawHtml = note.innerHTML
  const text = (note.textContent ?? '').replace(/\s+/g, ' ').trim()
  // Replace instructions like "抄到书边" with exam rationale framing while keeping useful domain terms
  let html = rawHtml
    .replace(/录音重点[:：]/g, '<strong>考点定位（课堂强调）：</strong>')
    .replace(/简答题(?:写成|不要写|必须写出)/g, '答题关键：把')
    .replace(/答题顺序[:：]/g, '<strong>采分顺序（按此链条写能逐点得分）：</strong>')
    .replace(
      /比较抓手[:：]/g,
      '<strong>比较题采分逻辑（抓对立维度写因果，而非背两句定义）：</strong>',
    )
    .replace(/易错点[:：]/g, '<strong>阅卷扣分陷阱（为什么错）：</strong>')
    .replace(/术语配对[:：]/g, '<strong>术语对应体系（混写会丢概念分）：</strong>')

  if (!html.startsWith('<strong>')) {
    const lead = text.slice(0, 12)
    html = `<strong>答题策略（为什么答这些点）：</strong>${html}`
    void lead
  }
  html +=
    '<p class="se-grading-tip">提分动作：先用 1 句中文或英文写出判断依据（因果逻辑），再写出对应英文关键词；比较题必须用「在……条件下 A 优于 B，但代价是 C」的句式收尾，避免绝对化表述。</p>'
  return html
}

/**
 * Upgrades the 292-page ledger from mechanical "write in margin" prompts to
 * exam-oriented reasons why a phrase matters, and adds keyword/vocab glosses.
 */
export function enhanceSoftwareEngineeringAppendix(html: string): string {
  if (typeof DOMParser === 'undefined') return html
  const doc = new DOMParser().parseFromString(html, 'text/html')
  enhanceSoftwareEngineeringAppendixElement(doc.body)
  return doc.body.innerHTML
}

/**
 * In-place variant: runs directly on an already-mounted container so callers
 * avoid re-parsing and re-serializing 338 KB of HTML.
 */
export function enhanceSoftwareEngineeringAppendixElement(root: ParentNode): void {
  root.querySelectorAll<HTMLElement>('.se-page-row').forEach((row) => {
    if (row.dataset.edsEnhanced === 'true') return
    row.dataset.edsEnhanced = 'true'
    const focus = (row.querySelector('.se-page-focus')?.textContent ?? '').trim()
    const excerptP = row.querySelector<HTMLElement>('.se-page-excerpt p')
    if (excerptP) annotateEnglishText(excerptP)
    const note = row.querySelector<HTMLElement>('.se-page-note')
    if (note) {
      const copyText = (row.querySelector('.se-page-copy')?.textContent ?? '')
        .replace(/^抄到书边[：:]\s*/, '')
        .trim()
      const cleanFocus = focus.replace(/[「」]/g, '')
      note.innerHTML = `<strong>答题分析</strong><p>本页考点「${escapeHtml(cleanFocus)}」的作用：${describeFocusReason(cleanFocus, copyText)}</p><span class="se-page-copy">核心术语链：${escapeHtml(copyText || focus)}</span>`
    }
  })
}

function describeFocusReason(focus: string, _chain?: string): string {
  if (/图|Figure|fig\./i.test(focus))
    return '图表题常要求「看图认模型 + 解释箭头/符号含义」，记住图中各节点名称并用英文术语说明它们之间的数据或控制关系，比背段落原文更稳。'
  if (/表|对比|区别/.test(focus))
    return '适合作为比较题和填空题的采分点，答题时抓住对立维度（适用场景、成本、响应变更能力），不要只罗列名词。'
  if (/定义|概念|属性|要素/.test(focus))
    return '属于三空填空与名词解释的直接来源，记住「中文含义 + 对应英文术语 + 一个典型例子」就能完整得分。'
  if (/风险|伦理|团队|人员|管理/.test(focus))
    return '属于简答与讨论题素材，答题时必须配具体情境后果或管理动作，不能停留在口号层面。'
  return '用于解释这一小节的核心机制；作答时先给结论，再用这里的术语链做 1–2 句因果展开即可。'
}
