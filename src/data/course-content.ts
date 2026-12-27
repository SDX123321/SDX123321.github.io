import type { Course, NavLink } from '../types/course'
import { courseMap } from './courses'
import { COURSE_NAV } from './course-nav'
import {
  enhanceSoftwareEngineeringHtml,
  enhanceSoftwareEngineeringAppendix,
} from '../lib/enhanceSoftwareEngineeringHtml'

export interface CourseContent extends Course {
  stylesheet?: string
  appendixHtml?: string
  appendixPlaceholder?: string
  initialHtml?: string
}

const chapters = import.meta.glob<string>(
  ['../content/*.html', '!../content/home-legacy.html', '!../content/*-pages.html'],
  { query: '?raw', import: 'default' },
)
const appendices = import.meta.glob<string>('../content/*-pages.html', {
  query: '?raw',
  import: 'default',
})
const styles = import.meta.glob<string>(
  [
    '../styles/courses/probability.css',
    '../styles/courses/os.css',
    '../styles/courses/algorithm.css',
    '../styles/courses/dsp.css',
    '../styles/courses/calculus.css',
    '../styles/courses/signals.css',
    '../styles/courses/software-engineering.css',
    '../styles/courses/graphics.css',
    '../styles/courses/database.css',
  ],
  { query: '?inline', import: 'default' },
)

const APPENDIX_PLACEHOLDER_ID = 'course-appendix-slot'
const APPENDIX_PLACEHOLDER = `<div id="${APPENDIX_PLACEHOLDER_ID}" data-appendix-loading="true"><div class="appendix-placeholder-card"><span class="appendix-spinner" aria-hidden="true"></span><p>正在准备 292 页逐页详注…</p></div></div>`

const courseCache = new Map<string, CourseContent>()

export async function loadCourseContent(id: string): Promise<CourseContent | undefined> {
  const cached = courseCache.get(id)
  if (cached) return cached

  const course = courseMap.get(id)
  const chapter = chapters[`../content/${id}.html`]
  if (!course || !chapter) return undefined

  const [html, nav, stylesheetResult] = await Promise.all([
    chapter(),
    Promise.resolve(COURSE_NAV[id]),
    styles[`../styles/courses/${id}.css`]
      ? styles[`../styles/courses/${id}.css`]()
      : Promise.resolve(undefined),
    Promise.resolve(undefined),
  ])
  const stylesheet =
    typeof stylesheetResult === 'string'
      ? stylesheetResult
      : (stylesheetResult as unknown as { default?: string } | undefined)?.default

  const appendixLoader = appendices[`../content/${id}-pages.html`]
  const appendixHtml = appendixLoader ? await appendixLoader() : undefined
  const processedHtml = id === 'software-engineering' ? enhanceSoftwareEngineeringHtml(html) : html
  const processedAppendix =
    id === 'software-engineering' && appendixHtml
      ? enhanceSoftwareEngineeringAppendix(appendixHtml)
      : appendixHtml
  const withAppendix = processedAppendix
    ? processedHtml.replace('<!-- COURSE_APPENDIX -->', processedAppendix)
    : processedHtml

  let enrichedHtml = withAppendix
  if (withAppendix.includes('<!-- REPLAY_')) {
    const replayModule = await import('./classroom-replay-content')
    enrichedHtml = await replayModule.insertReplayTopics(id, withAppendix)
  }

  const resolvedNav = mergeNavigation(nav ?? course.nav, enrichedHtml)
  const finalNav = resolvedNav.length ? resolvedNav : deriveNavFromHeadings(enrichedHtml)
  const result: CourseContent = {
    ...course,
    html: enrichedHtml,
    nav: finalNav,
    stylesheet: sanitizeCourseStylesheet(stylesheet, id),
  }

  if (id === 'software-engineering' && appendixHtml) {
    const start = enrichedHtml.indexOf('<h2 id="page-notes">')
    const end = enrichedHtml.indexOf('<h2 id="exam-practice">')
    if (start >= 0 && end > start) {
      const placeholder = `<div id="${APPENDIX_PLACEHOLDER_ID}"></div>`
      result.appendixHtml = enrichedHtml.slice(start, end)
      result.appendixPlaceholder = APPENDIX_PLACEHOLDER
      result.initialHtml = enrichedHtml.slice(0, start) + placeholder + enrichedHtml.slice(end)
    }
  }

  courseCache.set(id, result)
  return result
}

function mergeNavigation(curated: NavLink[], html: string): NavLink[] {
  const ids = new Set<string>()
  for (const m of html.matchAll(/\bid=["']([^"']+)["']/g)) ids.add(m[1])
  const result: NavLink[] = []
  const seen = new Set<string>()
  for (const link of curated) {
    if (!ids.has(link.id) || seen.has(link.id)) continue
    seen.add(link.id)
    result.push(link)
  }
  return result
}

export function sanitizeCourseStylesheet(
  css: string | undefined,
  courseId: string,
): string | undefined {
  if (!css) return undefined
  const scope = `.course-main.${courseId}`
  return css
    .replace(/@import\s+[^;]+;/g, '')
    .replace(
      /(^|[}\s])(html|body)(?=[\s,{.:#])/g,
      (_, prefix: string, tag: string) => `${prefix}${tag === 'html' ? ':root' : scope}`,
    )
}

function deriveNavFromHeadings(html: string): NavLink[] {
  const items: NavLink[] = []
  const re = /<h2[^>]*\bid=["']([^"']+)["'][^>]*>([\s\S]*?)<\/h2>/gi
  let match: RegExpExecArray | null
  while ((match = re.exec(html))) {
    const label = match[2]
      .replace(/<[^>]+>/g, '')
      .replace(/\s+/g, ' ')
      .trim()
    if (label && !items.some((item) => item.id === match![1])) items.push({ id: match[1], label })
  }
  return items
}
