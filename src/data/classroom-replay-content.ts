import { replayLessonId, reviewCourseIds } from './classroom-replay-links'
import { reviewRules } from './classroom-review-emphasis'
import { reviewFigures } from './classroom-review-figures'
import type { ConceptFigure } from './classroom-concept-diagram'
import { escapeText, renderConceptFigure } from './classroom-concept-visuals'

type CourseReplayNotes = {
  id: string
  lessons: {
    title: string
    chapter: string | null
    date: string
    start: string
    concepts: ReplayConcept[]
  }[]
}

type ReplayNotesFile = {
  courses: CourseReplayNotes[]
}

const REPLAY_MODULES: Record<string, () => Promise<{ default: ReplayNotesFile }>> = {
  graphics: () => import('./replay-notes/graphics.json'),
  database: () => import('./replay-notes/database.json'),
  software: () => import('./replay-notes/software.json'),
  image: () => import('./replay-notes/image.json'),
  'machine-learning': () => import('./replay-notes/machine-learning.json'),
}

const FIGURE_MODULES: Record<string, () => Promise<Record<string, Record<string, ConceptFigure>>>> =
  {
    graphics: () =>
      import('./replay-figures/graphics').then((m) => ({ graphics: m.graphicsFigures })),
    database: () =>
      import('./replay-figures/database').then((m) => ({ database: m.databaseFigures })),
    software: () =>
      import('./replay-figures/software').then((m) => ({ software: m.softwareFigures })),
    image: () => import('./replay-figures/image').then((m) => ({ image: m.imageFigures })),
    'machine-learning': () =>
      import('./replay-figures/machine-learning').then((m) => ({
        'machine-learning': m.mlFigures,
      })),
  }

const replayCache = new Map<string, ReplayNotesFile>()

export async function loadReplayNotesForCourse(
  courseId: string,
): Promise<ReplayNotesFile | undefined> {
  const replayId = Object.keys(reviewCourseIds).find(
    (key) => reviewCourseIds[key as keyof typeof reviewCourseIds] === courseId,
  )
  if (!replayId || !REPLAY_MODULES[replayId]) return undefined
  if (replayCache.has(replayId)) return replayCache.get(replayId)
  const [notes, figures] = await Promise.all([
    REPLAY_MODULES[replayId](),
    FIGURE_MODULES[replayId]?.() ?? Promise.resolve({}),
  ])
  figureCache.set(replayId, Object.values(figures)[0] ?? {})
  replayCache.set(replayId, notes.default)
  return notes.default
}

const figureCache = new Map<string, Record<string, ConceptFigure>>()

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

export async function insertReplayTopics(courseId: string, html: string): Promise<string> {
  const notes = await loadReplayNotesForCourse(courseId)
  if (!notes) return html.replace('<!-- REPLAY_LINK -->', '')
  const course = notes.courses[0]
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
              const figure = figureCache.get(course.id)?.[name]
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
