import { describe, expect, it } from 'vitest'
import { locateAnchor, readSelection } from '../src/features/annotation/textAnchor'

describe('course text anchors', () => {
  it('restores a quote across inline elements and normalized whitespace', () => {
    const root = document.createElement('div')
    root.innerHTML = '<p>读完  <em>这一</em>\n 小节再写题。</p>'
    const range = locateAnchor(root, { quote: '读完 这一 小节' })
    expect(range?.toString()).toBe('读完  这一\n 小节')
  })

  it('preserves the selected occurrence when two passages have identical text', () => {
    const root = document.createElement('div')
    root.innerHTML =
      '<details id="lesson"><p>同一句话</p><p>同一句话</p></details><p>同一句话</p>'
    document.body.append(root)
    const target = root.querySelectorAll('p')[1]!
    const range = document.createRange()
    range.selectNodeContents(target)
    const selection = window.getSelection()!
    selection.removeAllRanges()
    selection.addRange(range)
    try {
      const anchor = readSelection(root, selection, true)
      expect(anchor?.section).toBe('lesson')
      expect(anchor?.offset).toBe(4)
      expect(anchor && locateAnchor(root, anchor)?.startContainer.parentElement).toBe(target)
    } finally {
      selection.removeAllRanges()
      root.remove()
    }
  })

  it('returns no location for an ambiguous legacy quote', () => {
    const root = document.createElement('div')
    root.innerHTML = '<p>相同原文</p><p>相同原文</p>'
    expect(locateAnchor(root, { quote: '相同原文' })).toBeNull()
  })
})
