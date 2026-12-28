// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { applyContentComponents } from '../src/lib/applyContentComponents'
import { exampleForWord } from '../src/data/vocabExamples'
import { ContentTable, ContentTag, ContentVocabList, ContentRationale } from '../src/components/content'
import { mount } from '@vue/test-utils'

describe('shared knowledge & exam-type component library', () => {
  it('classifies legacy course blocks into shared contract classes without left bars or pills', () => {
    const root = document.createElement('div')
    root.innerHTML = `
      <aside class="se-margin-note" style="border-left: 4px solid red; background: blue; font-family: KaiTi"><strong>选题口令</strong><ul><li>a</li></ul></aside>
      <div class="quiz-container" data-type="fill"><input class="fill-input"></div>
      <div class="quiz-container" data-correct="1"><div class="quiz-q">Q</div></div>
      <span class="se-page-term">software specification</span>
      <span class="se-page-callout">P56</span>
      <table><thead><tr><th>视图</th></tr></thead><tbody><tr><td>逻辑</td></tr></tbody></table>
    `
    applyContentComponents(root)
    const note = root.querySelector<HTMLElement>('.se-margin-note')!
    expect(note.classList.contains('eds-k-rationale')).toBe(true)
    expect(note.style.borderLeft).toBe('')
    expect(root.querySelector('.eds-k-quiz-fill')).not.toBeNull()
    expect(root.querySelector('.eds-k-quiz-mcq')).not.toBeNull()
    expect(root.querySelectorAll('.eds-k-term-tag').length).toBe(1)
    expect(root.querySelector('.se-page-callout')?.classList.contains('eds-k-inline-tag')).toBe(true)
    expect(root.querySelector('table')?.classList.contains('eds-k-table')).toBe(true)
  })

  it('provides concrete Chinese examples for technical vocabulary', () => {
    expect(exampleForWord('composition')).toContain('订单')
    expect(exampleForWord('partitioning')).toContain('17')
    expect(exampleForWord('aggregation')).not.toBe(exampleForWord('composition'))
  })

  it('renders reusable Vue content components with shared EDS contract classes', () => {
    const table = mount(ContentTable, { props: { columns: ['视图', '内容'], rows: [['逻辑', '对象']] } })
    expect(table.find('table').classes()).toContain('eds-k-table')
    expect(table.find('th[scope="row"]').text()).toBe('逻辑')

    const vocab = mount(ContentVocabList, {
      props: { items: [{ term: 'composition', meaning: '组合', example: '订单与订单明细' }] },
    })
    expect(vocab.classes()).toContain('eds-vocab-block')
    expect(vocab.text()).toContain('订单与订单明细')

    const tag = mount(ContentTag, { props: { text: 'P56' } })
    expect(tag.classes()).toContain('eds-k-inline-tag')

    const rationale = mount(ContentRationale, { props: { label: '选题口令', items: ['外部系统 → context'] } })
    expect(rationale.classes()).toContain('eds-k-rationale')
  })
})
