// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { loadCourseContent } from '../src/data/course-content'
import generatedNotes from '../src/data/classroom-replay-notes.json'
import { replayLessonId, reviewCourseIds } from '../src/data/classroom-replay-links'
import { reviewRules } from '../src/data/classroom-review-emphasis'
import { conceptFigures } from '../src/data/classroom-concept-figures'

describe('classroom replay review pages', () => {
  it.each(generatedNotes.courses)('adds expandable concepts to $name', async (replayCourse) => {
    const id = reviewCourseIds[replayCourse.id as keyof typeof reviewCourseIds]
    const course = await loadCourseContent(id)
    expect(course).toBeDefined()

    const page = new DOMParser().parseFromString(course!.html!, 'text/html')
    const formattedLessons = replayCourse.lessons.filter((lesson) => lesson.chapter)
    const names = formattedLessons.flatMap((lesson) => lesson.concepts.map(({ name }) => name))
    expect(Object.keys(conceptFigures[replayCourse.id]).sort()).toEqual([...new Set(names)].sort())
    const figureCaptions = Array.from(page.querySelectorAll('figure.concept-figure > figcaption'))
    expect(figureCaptions).toHaveLength(names.length)
    expect(new Set(figureCaptions.map((caption) => caption.id)).size).toBe(names.length)
    expect(page.querySelectorAll('.course-replay-lesson')).toHaveLength(formattedLessons.length)
    expect(page.querySelector(`a[href="/classroom-replays?course=${replayCourse.id}"]`)).toBeTruthy()
    const figures = Array.from(page.querySelectorAll('figure.review-figure:not(.concept-figure)'))
    expect(figures.length).toBeGreaterThanOrEqual(2)
    for (const figure of figures) {
      expect(figure.querySelector('figcaption')?.id).toBe(figure.getAttribute('aria-labelledby'))
    }

    for (const lesson of formattedLessons) {
      const anchor = replayLessonId(lesson)
      const entry = page.getElementById(anchor)
      expect(entry, anchor).toBeTruthy()
      expect(course!.nav.some((link) => link.id === lesson.chapter)).toBe(true)
      expect(entry?.closest('section')?.getAttribute('aria-labelledby')).toBe(
        `replay-topics-${lesson.chapter}`,
      )
      expect(entry?.querySelector('a')?.getAttribute('href')).toBe(
        `/classroom-replays?course=${replayCourse.id}#${anchor}`,
      )

      const elements = Array.from(entry!.querySelectorAll('details.course-replay-concept'))
      expect(elements).toHaveLength(lesson.concepts.length)
      lesson.concepts.forEach((concept, index) => {
        const details = elements[index]
        expect(details.open).toBe(false)
        expect(details.querySelector('summary mark.review-highlight')?.textContent).toBe(
          concept.name,
        )
        expect(details.querySelector('summary span')?.textContent).toBe(concept.summary)
        expect(details.querySelector('p')?.textContent).toBe(concept.detail)
        const term = details.querySelector('summary small[lang="en"]')
        const englishSummary = details.querySelector(':scope > p[lang="en"]')
        if (['graphics', 'software', 'image'].includes(replayCourse.id)) {
          expect(concept.english?.term).toBeTruthy()
          expect(concept.english?.summary).toBeTruthy()
          expect(term?.textContent).toBe(concept.english?.term)
          expect(englishSummary?.textContent).toBe(concept.english?.summary)
        } else {
          expect(term).toBeNull()
          expect(englishSummary).toBeNull()
        }
        const figure = details.querySelector(':scope > .concept-figure')
        expect(figure, concept.name).toBeTruthy()
        expect(figure!.getAttribute('aria-labelledby')).toBe(figure!.querySelector('figcaption')?.id)
        const options = [...figure!.querySelectorAll<HTMLInputElement>('input[type="radio"]')]
        if (options.length) {
          expect(options.filter((input) => input.checked)).toHaveLength(1)
          expect(new Set(options.map((input) => input.name)).size).toBe(1)
          for (const option of options) {
            expect(page.getElementById(option.getAttribute('aria-controls')!)?.closest('figure')).toBe(figure)
          }
        }
        if (reviewRules[concept.name]) {
          expect(details.querySelector('p u.review-rule')?.textContent).toBe(
            reviewRules[concept.name],
          )
        }
      })
    }
  })
})
