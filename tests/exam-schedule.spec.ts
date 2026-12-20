import { describe, expect, it } from 'vitest'
import schedule from '../src/data/exam-schedule.json'
import { countdown, examDetails, findExams } from '../src/features/exam/schedule'

describe('期末考试安排', () => {
  it('按班级查到合班考试，按北京时间计算跨年日期和起止时间', () => {
    const result = findExams(schedule, ' b241602 ')
    expect(result.classId).toBe('B241602')
    const exams = result.rows.map(examDetails)
    expect(exams).toHaveLength(8)
    expect(exams.find((exam) => exam.code === 'JK1215F6S')).toMatchObject({
      room: '教3－208',
      weekday: '周二',
      startTime: Date.parse('2027-01-05T05:30:00Z'),
      endTime: Date.parse('2027-01-05T07:20:00Z'),
      courseId: 'image',
    })
    expect(countdown(86400001)).toBe('1 天 00:00:01')
  })

  it('区分班号后缀，不合并同一时段的不同考场', () => {
    const partial = findExams(schedule, 'Q240102')
    expect(partial.choices).toEqual(expect.arrayContaining(['Q240102(JK)', 'Q240102(TG)']))
    const exact = findExams(schedule, 'q240102（jk）')
    const rooms = exact.rows.filter((exam) => exam.course === '智能芯片基础与应用')
    expect(rooms.map((exam) => exam.room)).toEqual(['教3－512', '教3－513'])
    expect(new Set(rooms.map((exam) => examDetails(exam).id)).size).toBe(2)
  })

  it('按名称与代码查课程，区分相近课程和未明确的教室', () => {
    expect(findExams(schedule, 'jk1215f6s').rows).toHaveLength(1)
    const images = findExams(schedule, '数字图像处理').rows.map(examDetails)
    expect(images.find((exam) => exam.course.startsWith('遥感'))?.courseId).toBeUndefined()
    expect(images.filter((exam) => exam.courseId === 'image')).toHaveLength(1)
    expect(findExams(schedule, 'Q999999').rows).toHaveLength(0)
    expect(examDetails({ ...schedule[0], room: '无1' }).uncertainRoom).toBe(true)
  })

  it('保留原表的考场和班级记录，去掉教师工号', () => {
    const exams = schedule.map(examDetails)
    expect(new Set(exams.map((exam) => exam.id)).size).toBe(699)
    expect(new Set(exams.flatMap((exam) => exam.classes)).size).toBe(744)
    expect(exams.every((exam) => !exam.teacher.includes('/'))).toBe(true)
    expect(
      exams.every(
        (exam, index) =>
          exam.startTime < exam.endTime && (!index || exams[index - 1].startTime <= exam.startTime),
      ),
    ).toBe(true)
  })
})
