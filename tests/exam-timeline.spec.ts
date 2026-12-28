// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import ExamTimeline from '../src/features/exam/ExamTimeline.vue'
import { examDetails, findExams } from '../src/features/exam/schedule'
import schedule from '../src/data/exam-schedule.json'

describe('ExamTimeline with live now marker', () => {
  it('places the now marker between ongoing exams and future exams with real Beijing clock', () => {
    const items = findExams(schedule, 'B241603').rows.map(examDetails)
    const seExam = items.find((i) => i.course.includes('软件工程'))!
    const duringSe = seExam.startTime + 20 * 60 * 1000 // 20 mins into exam

    const wrapper = mount(ExamTimeline, {
      props: { items, now: duringSe, classId: 'B241603', simultaneous: new Set(), canHide: true },
    })

    const nowText = wrapper.find('.exam-timeline-now-label').text()
    expect(nowText).toContain('现在')
    const children = wrapper.findAll('.exam-timeline > li')
    const nowIdx = children.findIndex((li) => li.classes().includes('exam-timeline-now'))
    const firstAfter = children.slice(nowIdx + 1).find((li) => li.classes().includes('exam-timeline-item'))
    expect(firstAfter?.text()).not.toContain('软件工程')
    expect(wrapper.find('.exam-state-tag.is-ongoing').exists()).toBe(true)
  })
})
