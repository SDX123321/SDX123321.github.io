export interface ExamPlanItem {
  courseId: string
  courseName: string
  date: string
  start: string
  end: string
  endTime: number
  startTime: number
}

type RawExam = { course: string; date: string; start: string; end: string }

const ALIAS_GROUPS: [string, string[]][] = [
  ['probability', ['概率论与数理统计', '概率论(混合式)', '概率论', '数理统计']],
  ['os', ['操作系统', '操作系统原理']],
  ['algorithm', ['算法设计与分析', '算法与数据结构', '数据结构与算法']],
  ['dsp', ['数字信号处理B', '数字信号处理（双语）', '数字信号处理', 'DSP']],
  ['calculus', ['高等数学', '微积分', '常微分方程']],
  ['signals', ['信号与系统', '信号与系统(混合式）', '信号与系统(混合式)']],
  ['software-engineering', ['软件工程（双语）', '软件工程理论与实践', '软件工程']],
  ['graphics', ['计算机图形学']],
  ['database', ['数据库应用', '数据库系统原理', '数据库系统概论', '数据库']],
  [
    'image',
    [
      '数字图像处理(全英文)（混合式）',
      '数字图像处理（双语）',
      '数字图像处理',
      '数字图像处理(全英文)',
    ],
  ],
  ['machine-learning', ['机器学习', '人工智能与机器学习', '人工智能：模型与算法']],
  ['marxism', ['马克思主义基本原理']],
  ['maogai', ['毛泽东思想和中国特色社会主义理论体系概论']],
]

export function mapExamCourseToId(courseName: string): string | undefined {
  const clean = (s: string) =>
    s.replace(/\s+/g, '').replace(/（/g, '(').replace(/）/g, ')').toLowerCase()
  const target = clean(courseName)
  for (const [id, names] of ALIAS_GROUPS) {
    for (const n of names) {
      const cn = clean(n)
      if (target === cn || target.startsWith(cn) || (cn.length >= 4 && target.includes(cn)))
        return id
    }
  }
  return undefined
}

export function buildCoursePlan(exams: RawExam[]): ExamPlanItem[] {
  const byCourse = new Map<string, ExamPlanItem>()
  for (const exam of exams) {
    const courseId = mapExamCourseToId(exam.course)
    if (!courseId) continue
    const startTime = Date.parse(`${exam.date}T${exam.start}:00+08:00`)
    const endTime = Date.parse(`${exam.date}T${exam.end}:00+08:00`)
    const prev = byCourse.get(courseId)
    if (!prev || startTime < prev.startTime) {
      byCourse.set(courseId, {
        courseId,
        courseName: exam.course,
        date: exam.date,
        start: exam.start,
        end: exam.end,
        startTime,
        endTime,
      })
    }
  }
  return [...byCourse.values()].sort((a, b) => a.startTime - b.startTime)
}

type Listener = (plan: ExamPlanItem[], classLabel: string) => void
const listeners = new Set<Listener>()
let currentPlan: ExamPlanItem[] = []
let currentLabel = ''

export function publishCoursePlan(plan: ExamPlanItem[], label: string) {
  currentPlan = plan
  currentLabel = label
  for (const fn of listeners) fn(plan, label)
}

export function getCoursePlan(): { plan: ExamPlanItem[]; label: string } {
  return { plan: currentPlan, label: currentLabel }
}

export function subscribeCoursePlan(listener: Listener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
