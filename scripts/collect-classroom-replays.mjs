import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { chromium } from 'playwright-core'

const courseList = 'https://njupt.smartclass.cn/UserSpace/CourseList.aspx'
const semester = '2026-2027(学年)--1(学期)'
const { values } = parseArgs({
  options: {
    from: { type: 'string', default: '2026-08-01' },
    through: { type: 'string' },
    work: { type: 'string', default: 'tmp/classroom-replays' },
    profile: { type: 'string', default: 'tmp/classroom-chrome' },
    cdp: { type: 'string' },
    catalog: { type: 'string' },
    limit: { type: 'string' },
  },
})
function isDate(value) {
  if (!/^\d{4}-\d\d-\d\d$/.test(value ?? '') || Number.isNaN(Date.parse(value))) return false
  return new Date(value).toISOString().slice(0, 10) === value
}
if (!isDate(values.from) || !isDate(values.through) || values.from > values.through) {
  throw new Error('请用 --from 和 --through 指定有效的南京当地日期，输入格式为 YYYY-MM-DD。')
}
if (values.limit !== undefined && !/^(0|[1-9]\d*)$/.test(values.limit)) {
  throw new Error('--limit 必须是非负整数。')
}

const work = resolve(values.work)
await mkdir(work, { recursive: true })
const manifestPath = resolve(work, 'manifest.json')
const previous = await readFile(manifestPath, 'utf8').then(JSON.parse, (error) => {
  if (error.code !== 'ENOENT') throw error
  return { lessons: [] }
})
const browser = values.cdp ? await chromium.connectOverCDP(values.cdp) : null
const context = browser?.contexts()[0] ?? await chromium.launchPersistentContext(
  resolve(values.profile), { channel: 'chrome', headless: false },
)

async function waitForRows(page) {
  await page.locator('a.h4Click h4[title]').first().waitFor({ timeout: 30_000 })
}

async function listLessons(page) {
  await page.goto(courseList, { waitUntil: 'domcontentloaded', timeout: 30_000 })
  const semesterSelect = page.locator('#SelectBtmclass')
  if (!await semesterSelect.isVisible()) {
    console.log('请在打开的 Chrome 窗口完成校园登录，然后打开“录播课堂”。')
    await semesterSelect.waitFor({ timeout: 300_000 })
  }
  await semesterSelect.selectOption({ label: semester })
  const mine = page.getByText('与我相关', { exact: true }).filter({ visible: true })
  if (await mine.count() === 1) await mine.click()
  await page.locator('#startDT').fill(values.from)
  await page.locator('#endDT').fill(values.through)
  await page.locator('#query_btn').click()
  await page.waitForLoadState('networkidle', { timeout: 12_000 }).catch(() => {})
  await waitForRows(page)

  const lessons = new Map()
  const seen = new Set()
  const target = /^(计算机图形学|数据库应用|软件工程[（(]双语[）)]|数字图像处理\S*|机器学习)\s.+?(\d{4}-\d\d-\d\d) (\d\d:\d\d:\d\d)-(\d\d:\d\d:\d\d)$/
  for (;;) {
    const rows = await page.locator('a.h4Click h4[title]').evaluateAll((headings) =>
      headings.map((heading) => [heading.title, heading.parentElement.href]),
    )
    for (const [title, link] of rows) {
      const match = title.match(target)
      const id = new URL(link).searchParams.get('NewID')
      if (id) seen.add(id)
      if (match && id) {
        const [, course, date, start, end] = match
        lessons.set(id, { id, course, date, start, end })
      }
    }
    const next = page.locator('li.js-page-next:not(.ui-pager-disabled)')
    if (!await next.count()) break
    const first = page.locator('a.h4Click').first()
    const oldHref = await first.getAttribute('href')
    await next.click()
    await page.locator(`a.h4Click[href=${JSON.stringify(oldHref)}]`)
      .first().waitFor({ state: 'detached', timeout: 30_000 })
    await waitForRows(page)
  }
  const reported = await page.getByText(/共计[：:]\s*\d+\s*条/).first().textContent()
  if (Number(reported.match(/\d+/)?.[0]) !== seen.size) {
    throw new Error(`分页核对失败，实际读取 ${seen.size} 条不同录播，页面显示 ${reported}。`)
  }
  console.log(`核对 ${seen.size} 条关联录播，筛得 ${lessons.size} 条目标录播。`)
  return [...lessons.values()]
}

async function collectPlayer(page, lesson) {
  try {
    const url = new URL('/PlayPages/Video.aspx', courseList)
    url.searchParams.set('NewID', lesson.id)
    await page.goto(url.href, { waitUntil: 'domcontentloaded', timeout: 30_000 })
    if (new URL(page.url()).pathname.toLowerCase() !== url.pathname.toLowerCase()) {
      return { ...lesson, sources: [], issue: '播放页面需要登录或当前无法访问' }
    }
    await page.waitForFunction(() => [...document.querySelectorAll('video, audio')].some(
      (media) => media.currentSrc || media.getAttribute('src') ||
        media.querySelector('source[src]:not([src=""])'),
    ), null, { timeout: 15_000 }).catch(() => {})
    const sources = await page.locator('video, audio').evaluateAll((media) =>
      media.flatMap((element) => [
        element.currentSrc,
        element.getAttribute('src'),
        ...[...element.querySelectorAll('source[src]')].map((source) => source.getAttribute('src')),
      ].filter(Boolean).map((value) => ({ track: element.id, url: new URL(value, location.href).href }))),
    )
    const usable = [...new Map(sources.filter(({ url }) => {
      const source = new URL(url)
      return source.protocol === 'https:' && source.hostname.endsWith('.smartclass.cn') &&
        /\.(mp4|m3u8|mp3|m4a|webm|ogg)$/i.test(source.pathname)
    }).map((source) => [source.url, source])).values()]
    return { ...lesson, sources: usable, ...(usable.length ? {} : { issue: '播放器未提供可读取的媒体地址' }) }
  } catch {
    return { ...lesson, sources: [], issue: '播放器读取超时，可重新执行采集' }
  }
}

const owned = []
async function openPage() {
  const page = await context.newPage()
  owned.push(page)
  return page
}

try {
  const catalog = values.catalog
    ? JSON.parse(await readFile(values.catalog, 'utf8')).lessons
    : await listLessons(await openPage())
  const cached = new Map(previous.lessons.map((lesson) => [lesson.id, lesson]))
  const manifest = {
    semester, from: values.from, through: values.through,
    lessons: catalog.map((lesson) => ({
      ...lesson,
      sources: cached.get(lesson.id)?.sources?.length
        ? cached.get(lesson.id).sources
        : (lesson.sources ?? []),
    })),
  }
  async function save() {
    const temp = `${manifestPath}.tmp`
    await writeFile(temp, JSON.stringify(manifest, null, 2), 'utf8')
    await rename(temp, manifestPath)
  }
  await save()
  const queued = manifest.lessons
    .map((lesson, index) => ({ lesson, index }))
    .filter(({ lesson }) => !lesson.sources.length)
    .slice(0, values.limit === undefined ? Infinity : Number(values.limit))
  const pages = await Promise.all(queued.slice(0, 4).map(() => openPage()))
  for (let offset = 0; offset < queued.length; offset += 4) {
    const batch = queued.slice(offset, offset + 4)
    const complete = await Promise.all(batch.map(({ lesson }, index) => collectPlayer(pages[index], lesson)))
    complete.forEach((lesson, index) => {
      manifest.lessons[batch[index].index] = lesson
      console.log(`${lesson.course} ${lesson.date} ${lesson.start} ${lesson.sources.length ? '已取得媒体地址' : lesson.issue}`)
    })
    await save()
  }
} finally {
  if (browser) {
    await Promise.all(owned.map((page) => page.close().catch(() => {})))
    await browser.close()
  } else {
    await context.close()
  }
}
