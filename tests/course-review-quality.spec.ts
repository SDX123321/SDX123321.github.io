// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { loadCourseContent } from '../src/data/course-content'

const ENRICHED_COURSES = [
  { id: 'database', minQuizzes: 6, minFigures: 3 },
  { id: 'machine-learning', minQuizzes: 6, minFigures: 4 },
  { id: 'image', minQuizzes: 7, minFigures: 5 },
  { id: 'graphics', minQuizzes: 8, minFigures: 5 },
  { id: 'software-engineering', minQuizzes: 18, minFigures: 2 },
] as const

describe('enriched review courses', () => {
  it.each(ENRICHED_COURSES)(
    'provides explained quizzes, valid figures, and linked nav anchors for $id',
    async ({ id, minQuizzes, minFigures }) => {
      const course = await loadCourseContent(id)
      expect(course).toBeDefined()

      const doc = new DOMParser().parseFromString(course!.html!, 'text/html')

      for (const link of course!.nav) {
        expect(doc.getElementById(link.id), `${id}#${link.id}`).not.toBeNull()
      }

      const quizzes = Array.from(
        doc.querySelectorAll<HTMLElement>('.quiz-container[data-correct]'),
      )
      expect(quizzes.length).toBeGreaterThanOrEqual(minQuizzes)

      for (const quiz of quizzes) {
        const correct = Number(quiz.dataset.correct)
        const options = quiz.querySelectorAll('input[type="radio"]')
        expect(Number.isInteger(correct)).toBe(true)
        expect(correct).toBeGreaterThanOrEqual(0)
        expect(correct).toBeLessThan(options.length)
        expect(quiz.dataset.explain?.trim().length ?? 0).toBeGreaterThan(10)
        expect(quiz.querySelector('.quiz-btn')).not.toBeNull()
        expect(quiz.querySelector('.quiz-result')).not.toBeNull()
      }

      const figures = Array.from(
        doc.querySelectorAll<HTMLElement>('figure.review-figure:not(.concept-figure)'),
      )
      expect(figures.length).toBeGreaterThanOrEqual(minFigures)
      for (const figure of figures) {
        const caption = figure.querySelector('figcaption')
        expect(caption?.id).toBeTruthy()
        expect(figure.getAttribute('aria-labelledby')).toBe(caption?.id)
      }
    },
  )
})
