import type { Course } from '../types/course'
import { courseMap } from './courses'
import { COURSE_NAV } from './course-nav'
import {
  enhanceSoftwareEngineeringHtml,
  enhanceSoftwareEngineeringAppendix,
} from '../lib/enhanceSoftwareEngineeringHtml'
import { buildCourseNav, prepareNavAnchors } from '../lib/courseNavBuilder'

export interface CourseContent extends Course {
  stylesheet?: string
  appendixHtml?: string
  appendixPlaceholder?: string
  appendixRaw?: string
  hasAppendix?: boolean
  appendixLoaded?: boolean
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

  const [html, stylesheetResult] = await Promise.all([
    chapter(),
    styles[`../styles/courses/${id}.css`]
      ? styles[`../styles/courses/${id}.css`]()
      : Promise.resolve(undefined),
  ])
  const stylesheet =
    typeof stylesheetResult === 'string'
      ? stylesheetResult
      : (stylesheetResult as unknown as { default?: string } | undefined)?.default

  const processedHtml = id === 'software-engineering' ? enhanceSoftwareEngineeringHtml(html) : html

  let enrichedHtml = processedHtml
  if (processedHtml.includes('<!-- REPLAY_')) {
    const replayModule = await import('./classroom-replay-content')
    enrichedHtml = await replayModule.insertReplayTopics(id, processedHtml)
  }

  const curatedNav = COURSE_NAV[id] ?? course.nav
  const appendixLoader = appendices[`../content/${id}-pages.html`]
  const rawAppendix = appendixLoader ? await appendixLoader() : undefined

  let initialHtml = enrichedHtml
  const fullDoc = new DOMParser().parseFromString(
    rawAppendix ? enrichedHtml.replace('<!-- COURSE_APPENDIX -->', rawAppendix) : enrichedHtml,
    'text/html',
  )
  prepareNavAnchors(fullDoc)
  const finalNav = buildCourseNav(curatedNav, fullDoc)

  if (rawAppendix) {
    const pageNotes = fullDoc.getElementById('page-notes')
    const stopNode = fullDoc.getElementById('exam-practice')
    if (pageNotes && stopNode) {
      // Keep the <h2 id="page-notes"> heading itself in initial HTML so its anchor
      // is immediately scrollable; insert the lazy appendix slot right after it.
      const slot = fullDoc.createElement('div')
      slot.innerHTML = APPENDIX_PLACEHOLDER
      const markerNode = slot.firstElementChild ?? slot
      pageNotes.parentNode?.insertBefore(markerNode, pageNotes.nextSibling)
      let node: ChildNode | null = markerNode.nextSibling
      while (node && node !== stopNode) {
        const next = node.nextSibling
        node.parentNode?.removeChild(node)
        node = next
      }
      initialHtml = fullDoc.body.innerHTML
    }
  } else {
    initialHtml = fullDoc.body.innerHTML
  }

  const appendixSource = rawAppendix
  let fullHtmlCache: string | undefined
  let appendixHtmlCache: string | undefined

  const ensureAppendixHtml = () => {
    if (appendixHtmlCache !== undefined) return appendixHtmlCache
    if (!appendixSource) return undefined
    const enhanced = enhanceSoftwareEngineeringAppendix(appendixSource)
    // Assign the exact same deterministic IDs as fullDoc so tests & anchors agree
    const holder = new DOMParser().parseFromString(enhanced, 'text/html')
    prepareNavAnchors(holder)
    // Extract only the inner rows/sections belonging to appendix (exclude duplicated surrounding body wrappers)
    appendixHtmlCache = holder.body.innerHTML
    return appendixHtmlCache
  }

  // Precompute main body's ID-assigned slice from fullDoc so string replacement is exact and fast.
  const pageNotesInFull = fullDoc.getElementById('page-notes')
  const examPracticeInFull = fullDoc.getElementById('exam-practice')
  let baseWithPlaceholder = initialHtml
  if (appendixSource && pageNotesInFull && examPracticeInFull) {
    // FullDoc body has all IDs assigned; replace its appendix section with a placeholder to get exact main slice
    const clone = fullDoc.body.cloneNode(true) as HTMLElement
    const pn = clone.querySelector('#page-notes')
    const ep = clone.querySelector('#exam-practice')
    if (pn && ep) {
      const slot = clone.ownerDocument.createElement('div')
      slot.innerHTML = APPENDIX_PLACEHOLDER
      pn.parentNode?.insertBefore(slot.firstElementChild ?? slot, pn.nextSibling)
      // Remove siblings between the slot marker and exam-practice cleanly
      const marker = clone.querySelector('[data-appendix-loading="true"]')
      let cur: ChildNode | null = marker ? marker.nextSibling : null
      while (cur && cur !== ep) {
        const next = cur.nextSibling
        cur.parentNode?.removeChild(cur)
        cur = next
      }
      baseWithPlaceholder = clone.innerHTML
    }
  }

  const result: CourseContent = {
    ...course,
    get html() {
      if (fullHtmlCache !== undefined) return fullHtmlCache
      if (!appendixSource) {
        fullHtmlCache = initialHtml
        return fullHtmlCache
      }
      const appendix = ensureAppendixHtml() || ''
      // Appendix HTML is raw fragment (sections without outer body); extract inner of its section range if wrapper added
      const doc = new DOMParser().parseFromString(appendix, 'text/html')
      // Keep elements starting from <h2 id="page-notes"> through end (matching initialHtml slice semantics)
      let htmlFrag = ''
      const pn = doc.getElementById('page-notes')
      if (pn) {
        let node: ChildNode | null = pn
        while (node) {
          htmlFrag += (node as Element).outerHTML ?? node.textContent ?? ''
          node = node.nextSibling
        }
      } else {
        htmlFrag = appendix
      }
      fullHtmlCache = baseWithPlaceholder.replace(APPENDIX_PLACEHOLDER, () => htmlFrag)
      return fullHtmlCache
    },
    set html(value: string | undefined) {
      fullHtmlCache = value
    },
    get appendixHtml() {
      return ensureAppendixHtml()
    },
    set appendixHtml(value: string | undefined) {
      appendixHtmlCache = value
    },
    nav: finalNav.length ? finalNav : curatedNav,
    stylesheet: sanitizeCourseStylesheet(stylesheet, id),
    initialHtml,
    ...(appendixSource
      ? {
          appendixRaw: appendixSource,
          appendixPlaceholder: APPENDIX_PLACEHOLDER,
          hasAppendix: true,
        }
      : {}),
  }

  courseCache.set(id, result)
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
