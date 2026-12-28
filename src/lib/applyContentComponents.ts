/**
 * Semantic content component library adapter.
 * Maps legacy per-course HTML blocks across ALL courses to shared knowledge/exam
 * type contracts (.eds-k-*) styled in src/styles/content-components.css.
 */
export type KnowledgeKind =
  | 'rationale'
  | 'example'
  | 'quiz-mcq'
  | 'quiz-fill'
  | 'quiz-essay'
  | 'glossary'
  | 'exam-map'
  | 'replay-lesson'
  | 'replay-concept'
  | 'figure'
  | 'table'
  | 'chapter-intro'

export function applyContentComponents(root: HTMLElement): void {
  // Clean obsolete login-gate wording left in legacy static HTML
  for (const el of root.querySelectorAll<HTMLElement>('a, p, span')) {
    if (el.children.length === 0 && el.textContent) {
      const t = el.textContent
      const cleaned = t
        .replace(/（需登录）/g, '')
        .replace(/登录后即可下载/g, '点击即可下载')
        .replace(/登录后下载/g, '直接下载')
      if (cleaned !== t) el.textContent = cleaned
    }
  }

  // 1. Answer rationale / grading logic blocks -> pure typographic reading block (no KaiTi, no box)
  root
    .querySelectorAll<HTMLElement>(
      '.se-margin-note, .db-points, .keypoint, .key-point, .note:not(.se-page-note)',
    )
    .forEach((el) => {
      el.classList.add('eds-k-rationale')
      el.style.removeProperty('background')
      el.style.removeProperty('border-left')
      el.style.removeProperty('border-left-color')
      el.style.removeProperty('border')
      el.style.removeProperty('box-shadow')
      el.style.removeProperty('font-family')
    })

  // Inline exam margin notes in SE appendix (aside.se-page-note) keep normal sans too
  root.querySelectorAll<HTMLElement>('.se-page-note').forEach((el) => {
    el.classList.add('eds-k-rationale-compact')
    el.style.removeProperty('font-family')
    el.style.removeProperty('background')
  })

  // 2. Worked examples (stem / solution) -> shared example container
  root
    .querySelectorAll<HTMLElement>(
      '.db-entry, .cg-entry, .example:not(.se-example), .se-exam-question',
    )
    .forEach((el) => {
      el.classList.add('eds-k-example')
      el.style.removeProperty('border-left')
      el.style.removeProperty('background')
    })

  // 3. Quizzes: distinguish MCQ, fill-in-the-blank, essay
  root.querySelectorAll<HTMLElement>('.quiz-container').forEach((box) => {
    const type = box.dataset.type
    if (type === 'fill' || box.querySelector('.fill-input')) box.classList.add('eds-k-quiz-fill')
    else if (type === 'essay' || box.querySelector('.essay-answer'))
      box.classList.add('eds-k-quiz-essay')
    else box.classList.add('eds-k-quiz-mcq')
  })

  // 4. Terminology & vocabulary: text-only terms, no pills/badges/graphics
  root.querySelectorAll<HTMLElement>('.se-page-term, .se-page-core').forEach((el) => {
    el.classList.add('eds-k-term-tag')
    el.removeAttribute('style')
  })
  root.querySelectorAll<HTMLElement>('.se-vocab-inline:not(.eds-vocab-block)').forEach((el) => {
    el.classList.add('eds-k-glossary')
  })

  // 5. Chapter exam orientation block
  root.querySelectorAll<HTMLElement>('.se-chapter-exam-map').forEach((el) => {
    el.classList.add('eds-k-exam-map')
  })

  // 6. Chapter intro lead paragraphs
  root
    .querySelectorAll<HTMLElement>('.se-chapter-intro, .subtitle, .chapter-desc')
    .forEach((el) => {
      el.classList.add('eds-k-chapter-intro')
    })

  // 7. Classroom replay blocks: unify all courses to clean non-card reading sections
  root.querySelectorAll<HTMLElement>('.course-replay-lesson').forEach((el) => {
    el.classList.add('eds-k-replay-lesson')
  })
  root.querySelectorAll<HTMLElement>('details.course-replay-concept').forEach((el) => {
    el.classList.add('eds-k-replay-concept')
    const summary = el.querySelector(':scope > summary')
    if (summary) summary.setAttribute('role', 'button')
  })

  // 8. Figures and tables -> unified clean typographic tables, borderless figure containers
  root
    .querySelectorAll<HTMLElement>('figure.review-figure, figure.concept-figure')
    .forEach((fig) => {
      fig.classList.add('eds-k-figure')
    })

  root.querySelectorAll<HTMLTableElement>('table').forEach((table) => {
    if (table.closest('.code-block')) return
    table.classList.add('eds-k-table')
  })

  // 9. Unify badges/chips left in content into text-only markers (no outline pills)
  root.querySelectorAll<HTMLElement>('.tag, .badge, .cg-tag, .se-page-callout').forEach((el) => {
    el.classList.add('eds-k-inline-tag')
  })
}
