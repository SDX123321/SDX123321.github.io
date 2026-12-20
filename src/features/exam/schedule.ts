import { courses } from '../../data/courses'

export type Exam = (typeof import('../../data/exam-schedule.json'))[number]

function normalize(text: string) {
  return text.normalize('NFKC').replace(/\s/g, '').toUpperCase()
}

function courseName(text: string) {
  return normalize(text).replace(/\((全英文|混合式|双语)\)/g, '')
}

const notes = new Map(courses.map((course) => [courseName(course.name), course.id]))
notes.set('数字信号处理B', 'dsp')

export function findExams(schedule: Exam[], input: string) {
  const term = normalize(input)
  const matches = new Set<string>()
  const results = schedule.filter((exam) => {
    for (const name of exam.classes) {
      if (name.includes(term)) matches.add(name)
    }
    return normalize(exam.course).includes(term) || normalize(exam.code) === term
  })
  if (results.length && !matches.has(term)) return { classId: '', choices: [], rows: results }
  const classId = matches.has(term) ? term : matches.size === 1 ? [...matches][0] : ''
  return {
    classId,
    choices: classId ? [] : [...matches].sort(),
    rows: classId ? schedule.filter((exam) => exam.classes.includes(classId)) : results,
  }
}

export function examDetails(exam: Exam) {
  const startTime = Date.parse(`${exam.date}T${exam.start}:00+08:00`)
  const endTime = Date.parse(`${exam.date}T${exam.end}:00+08:00`)
  const day = new Date(`${exam.date}T00:00:00Z`).getUTCDay()
  return {
    ...exam,
    id: [exam.code, exam.date, exam.start, exam.campus, exam.room, exam.classes.join(',')].join(
      '|',
    ),
    startTime,
    endTime,
    weekday: `周${'日一二三四五六'[day]}`,
    courseId: notes.get(courseName(exam.course)),
    uncertainRoom: /^无\d*$/.test(exam.room),
  }
}

export function countdown(milliseconds: number) {
  const seconds = Math.ceil(milliseconds / 1000)
  const days = Math.floor(seconds / 86400)
  const time = [Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60]
    .map((part) => String(part).padStart(2, '0'))
    .join(':')
  return days ? `${days} 天 ${time}` : time
}
