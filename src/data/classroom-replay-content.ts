import generatedNotes from './classroom-replay-notes.json'
import { replayLessonId, reviewCourseIds } from './classroom-replay-links'
import { reviewRules } from './classroom-review-emphasis'
import { reviewFigures } from './classroom-review-figures'
import { conceptFigures } from './classroom-concept-figures'
import { escapeText, renderConceptFigure } from './classroom-concept-visuals'

export type ReplayConcept = {
  name: string
  summary: string
  detail: string
  english?: { term: string; summary: string }
}

function underlineRule(detail: string, phrase?: string) {
  const start = phrase ? detail.indexOf(phrase) : -1
  if (!phrase || start < 0) return escapeText(detail)

  return `${escapeText(detail.slice(0, start))}<u class="review-rule">${escapeText(phrase)}</u>${escapeText(detail.slice(start + phrase.length))}`
}

function renderFigure(id: string) {
  const figure = reviewFigures[id]
  if (!figure) return ''

  const isSequence = Boolean(figure.links && figure.links.every((link) => link === '→'))
  const list = isSequence ? 'ol' : 'ul'
  const items = figure.items
    .map(
      ([label, description], index) => `<li>
        ${index === 0 || !figure.links ? '' : `<span class="review-figure-connector" aria-hidden="true">${escapeText(figure.links[index - 1])}</span>`}
        <div><strong>${escapeText(label)}</strong><span>${escapeText(description)}</span></div>
      </li>`,
    )
    .join('')

  return `<figure class="review-figure" aria-labelledby="figure-${id}">
    <figcaption id="figure-${id}">${escapeText(figure.caption)}</figcaption>
    <${list} class="review-figure-items">${items}</${list}>
    ${figure.takeaway ? `<p>${escapeText(figure.takeaway)}</p>` : ''}
  </figure>`
}

export function insertReplayTopics(courseId: string, html: string) {
  const course = generatedNotes.courses.find(
    ({ id }) => reviewCourseIds[id as keyof typeof reviewCourseIds] === courseId,
  )
  if (!course) return html

  const replayUrl = `${import.meta.env.BASE_URL}classroom-replays?course=${course.id}`
  return html
    .replace('<!-- REPLAY_LINK -->', `<a href="${replayUrl}">查看逐节录播笔记与回看时间点</a>`)
    .replace(/<!-- REPLAY_FIGURE:([\w-]+) -->/g, (_, id: string) => renderFigure(id))
    .replace(/<!-- REPLAY_TOPICS:([\w-]+) -->/g, (_, chapter: string) => {
      const lessons = course.lessons.filter((lesson) => lesson.chapter === chapter)
      if (!lessons.length) return ''
      const entries = lessons
        .map((lesson) => {
          const lessonId = replayLessonId(lesson)
          const concepts = lesson.concepts
            .map(({ name, summary, detail, english }: ReplayConcept, index) => {
              const figure = conceptFigures[course.id]?.[name]
              return `
                <details class="course-replay-concept">
                  <summary>
                    <strong><mark class="review-highlight">${escapeText(name)}</mark></strong>
                    ${english ? `<small class="course-replay-term" lang="en">${escapeText(english.term)}</small>` : ''}
                    <span>${escapeText(summary)}</span>
                  </summary>
                  <p>${underlineRule(detail, reviewRules[name])}</p>
                  ${english ? `<p lang="en">${escapeText(english.summary)}</p>` : ''}
                  ${figure ? renderConceptFigure(`${lessonId}-concept-${index + 1}`, figure) : ''}
                </details>`
            })
            .join('')
          return `
            <article class="course-replay-lesson" id="${lessonId}">
              <h4>${escapeText(lesson.title)}</h4>
              <a class="course-replay-source" href="${replayUrl}#${lessonId}">${lesson.date} ${lesson.start} · 重点与回看标注</a>
              <div class="course-replay-concepts">${concepts}</div>
            </article>`
        })
        .join('')
      return `
        <section class="course-replay-topics" aria-labelledby="replay-topics-${chapter}">
          <h3 id="replay-topics-${chapter}">课堂知识点</h3>
          ${entries}
        </section>`
    })
}
