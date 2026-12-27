// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { detectCodeLanguage, highlightCode } from '../src/lib/codeHighlight'
import { enhanceCourseDom } from '../src/lib/enhanceCourseHtml'
import { loadCourseContent, sanitizeCourseStylesheet } from '../src/data/course-content'

describe('course modernization helpers', () => {
  it('highlights SQL keywords, strings, comments and numbers without executing markup', () => {
    const html = highlightCode("SELECT Sno FROM Student WHERE Name = 'Li' AND Grade >= 90; -- filter <script>")
    expect(html).toContain('<span class="token keyword">SELECT</span>')
    expect(html).toContain('<span class="token number">90</span>')
    expect(html).toContain('token string')
    expect(html).toContain('token comment')
    expect(html).not.toContain('<script>')
  })

  it('detects Java vs relational algebra vs plain ASCII diagrams', () => {
    expect(detectCodeLanguage('String strURL = "jdbc:kingbase://localhost"; Class.forName("x");')).toBe('java')
    expect(detectCodeLanguage("π_SNO( σ_{JNO='J1'}(SPJ) )")).toBe('algebra')
    expect(detectCodeLanguage('  ┌──┐\n  │科│\n  └──┘')).toBe('text')
  })

  it('strips inline handlers, wraps code blocks and splits stem/solution panes', () => {
    const root = document.createElement('div')
    root.innerHTML = `
      <h2 id="ch">Chapter</h2>
      <article class="db-entry">
        <h3>Example title</h3>
        <p>Find all students in 2024.</p>
        <div class="db-answer"><p>Answer here</p></div>
      </article>
      <div class="example"><strong>例：求概率</strong><br><strong>解：</strong>结果为 0.5</div>
      <h3 class="collapsible open" onclick="toggleCollapse(this)">Toggle</h3><div class="collapsible-content show">Body</div>
      <pre><code>SELECT * FROM Student;</code></pre>
    `
    enhanceCourseDom(root)
    expect(root.querySelector('[onclick]')).toBeNull()
    expect(root.querySelector('.db-entry.has-side-solution')).not.toBeNull()
    expect(root.querySelector('.db-entry-stem')?.textContent).toContain('Find all students')
    expect(root.querySelector('.db-entry-solution')?.textContent).toContain('Answer here')
    expect(root.querySelector('.example-split .example-stem')).not.toBeNull()
    expect(root.querySelector('.code-block.code-lang-sql')).not.toBeNull()
    expect(root.querySelector('.code-copy-btn')).not.toBeNull()
    expect(root.querySelector('h3.collapsible')?.getAttribute('aria-expanded')).toBe('true')
  })

  it('scopes legacy body/html CSS rules and strips @import', () => {
    const css = '@import url("x.css"); body { background: red; } html { font-size: 15px; } .kb body { color: blue; }'
    const cleaned = sanitizeCourseStylesheet(css, 'probability')!
    expect(cleaned).not.toContain('@import')
    expect(cleaned).toContain('.course-main.probability { background: red; }')
    expect(cleaned).toContain(':root { font-size: 15px; }')
  })

  it('keeps every database nav group and subheading anchor present in rendered HTML', async () => {
    const course = await loadCourseContent('database')
    expect(course).toBeDefined()
    expect(course!.nav.length).toBe(10)
    const doc = new DOMParser().parseFromString(course!.html!, 'text/html')
    for (const link of course!.nav) {
      expect(doc.getElementById(link.id), link.id).not.toBeNull()
      for (const child of link.children ?? []) {
        expect(doc.getElementById(child.id), child.id).not.toBeNull()
      }
    }
    expect(doc.querySelector('nav[aria-label="考点速查"] a[href="#templates"]')).not.toBeNull()
  })

  it('splits software-engineering initial HTML and mounts 292 appendix rows', async () => {
    const course = await loadCourseContent('software-engineering')
    expect(course?.initialHtml).toBeTruthy()
    expect(course?.appendixHtml).toBeTruthy()
    const initialDoc = new DOMParser().parseFromString(course!.initialHtml!, 'text/html')
    expect(initialDoc.querySelectorAll('.se-page-row')).toHaveLength(0)
    const fullDoc = new DOMParser().parseFromString(course!.html!, 'text/html')
    expect(fullDoc.querySelectorAll('.se-page-row')).toHaveLength(292)
  })
})
