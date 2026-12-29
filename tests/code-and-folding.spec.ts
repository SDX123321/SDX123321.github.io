// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { enhanceCourseDom } from '../src/lib/enhanceCourseHtml'
import { detectCodeLanguage } from '../src/lib/codeHighlight'

describe('code theme, sub-question pairing and recording-first PPT folding', () => {
  it('detects schema blocks and wraps even plain text pre inside VS Code code-block container', () => {
    const schema = "S(SNO, SNAME, STATUS, CITY)      -- 供应商\nP(PNO, PNAME, COLOR, WEIGHT) -- 零件"
    expect(detectCodeLanguage(schema)).toBe('schema')

    const root = document.createElement('div')
    root.innerHTML = `<pre><code>${schema}</code></pre><pre><code>普通说明文字</code></pre>`
    enhanceCourseDom(root)
    expect(root.querySelectorAll('.code-block')).toHaveLength(2)
    expect(root.querySelectorAll('pre.code-plain')).toHaveLength(0)
    expect(root.querySelector('.code-lang-schema')).not.toBeNull()
  })

  it('pairs each sub-question in multi-part db-entry so answers stay next to stems', () => {
    const root = document.createElement('div')
    root.innerHTML = `
      <article class="db-entry">
        <h3>例 2-1</h3>
        <p class="db-meta">原题</p>
        <h4>① 第一问</h4><pre><code>π_A(R)</code></pre><p>结果：{1}</p>
        <h4>② 第二问</h4><pre><code>π_B(R)</code></pre><p>结果：{2}</p>
        <div class="db-answer"><p>总结</p></div>
      </article>
    `
    enhanceCourseDom(root)
    const art = root.querySelector('article.db-entry')!
    expect(art.classList.contains('has-subqa-layout')).toBe(true)
    const subs = art.querySelectorAll('.db-subqa')
    expect(subs).toHaveLength(2)
    expect(subs[0].querySelector('.db-subqa-stem')?.textContent).toContain('① 第一问')
    expect(subs[0].querySelector('.db-subqa-ans')?.textContent).toContain('{1}')
    expect(subs[1].querySelector('.db-subqa-stem')?.textContent).toContain('② 第二问')
    expect(subs[1].querySelector('.db-subqa-ans')?.textContent).toContain('{2}')
    expect(art.querySelector('.db-subqa-summary')?.textContent).toContain('总结')
  })

  it('expands recording-linked PPT sections by default and collapses unmentioned ones', () => {
    const root = document.createElement('div')
    root.innerHTML = `
      <h2 id="sql">SQL</h2>
      <section class="ppt-supplement"><h3 id="ppt-c3-view-details">视图深化</h3><p>视图内容</p></section>
      <section class="ppt-supplement"><h3 id="ppt-c3-any-all">ANY 与 ALL</h3><p>子查询细节</p></section>
    `
    enhanceCourseDom(root)
    const linked = root.querySelector<HTMLElement>('#ppt-c3-view-details')!.closest('.ppt-collapsible') as HTMLElement
    const unlinked = root.querySelector<HTMLElement>('#ppt-c3-any-all')!.closest('.ppt-collapsible') as HTMLElement
    expect(linked.dataset.expanded).toBe('true')
    expect(linked.classList.contains('is-collapsed')).toBe(false)
    expect(unlinked.dataset.expanded).toBe('false')
    expect(unlinked.classList.contains('is-collapsed')).toBe(true)
    expect(unlinked.querySelector<HTMLElement>('.ppt-collapse-body')?.hidden).toBe(true)
  })
})
