import type { TextAnchor } from './community'

const excluded =
  'script, style, textarea, select, button, [hidden], [aria-hidden="true"], .katex-html, mjx-assistive-mml'
const normalize = (value: string) => value.replace(/\s+/gu, ' ')

function textNodes(root: HTMLElement) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (node) =>
      node.parentElement?.closest(excluded) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
  })
  const nodes: Text[] = []
  for (let node = walker.nextNode(); node; node = walker.nextNode()) nodes.push(node as Text)
  return nodes
}

export function readSelection(
  root: HTMLElement,
  selection: Selection | null,
  rememberOffset = false,
): TextAnchor | null {
  if (!selection?.rangeCount || selection.isCollapsed) return null
  const range = selection.getRangeAt(0)
  if (!root.contains(range.commonAncestorContainer) || !selection.toString().trim()) return null
  const start = range.startContainer
  const end = range.endContainer
  if (start.parentElement?.closest(excluded) || end.parentElement?.closest(excluded)) return null

  const source = start.parentElement?.closest<HTMLElement>(
    'section[id], article[id], details[id], [data-annotation-section][id]',
  )
  const section = source && root.contains(source) && source.contains(end) ? source.id : undefined
  const clone = document.createElement('div')
  clone.append(range.cloneContents())
  clone.querySelectorAll(excluded).forEach((element) => element.remove())
  const selectedText = clone.textContent ?? ''
  const quote = normalize(selectedText).trim()
  if (!quote || [...quote].length > 1000) return null
  return {
    quote,
    section,
    prefix:
      start instanceof Text
        ? [...normalize(start.data.slice(0, range.startOffset))].slice(-48).join('')
        : undefined,
    suffix:
      end instanceof Text
        ? [...normalize(end.data.slice(range.endOffset))].slice(0, 48).join('')
        : undefined,
    offset: rememberOffset
      ? quoteOffset(section && source ? source : root, range, selectedText)
      : undefined,
  }
}

function quoteOffset(scope: HTMLElement, range: Range, selection: string) {
  const before = []
  for (const node of textNodes(scope)) {
    if (node === range.startContainer) {
      before.push(node.data.slice(0, range.startOffset))
      break
    }
    if (range.comparePoint(node, 0) !== -1) break
    before.push(node.data)
  }
  return normalize(before.join('') + (selection.match(/^\s+/u)?.[0] ?? '')).length
}

export function locateAnchor(root: HTMLElement, anchor: TextAnchor): Range | null {
  const section = anchor.section && document.getElementById(anchor.section)
  const scope = section && root.contains(section) ? section : root
  const local = locateWithin(scope, anchor, Boolean(section) || !anchor.section)
  return local || (scope !== root ? locateWithin(root, anchor, false) : null)
}

function locateWithin(scope: HTMLElement, anchor: TextAnchor, matchOffset: boolean) {
  const nodes = textNodes(scope)
  const text = nodes.map(({ data }) => data).join('')
  const quote = normalize(anchor.quote).trim()
  if (!quote) return null

  const content = normalize(text)
  let best = -1
  let bestScore = -1
  let tied = false
  for (let start = content.indexOf(quote); start >= 0; start = content.indexOf(quote, start + 1)) {
    const prefix = anchor.prefix
    const suffix = anchor.suffix
    const contextScore =
      Number(
        Boolean(prefix && content.slice(Math.max(0, start - prefix.length), start) === prefix),
      ) + Number(Boolean(suffix && content.startsWith(suffix, start + quote.length)))
    const score = contextScore * 2 + Number(matchOffset && anchor.offset === start)
    if (score > bestScore) {
      best = start
      bestScore = score
      tied = false
    } else if (score === bestScore) {
      tied = true
    }
  }
  if (best < 0 || tied) return null

  const bound = best + quote.length
  let startIndex = best
  let endIndex = bound
  let removed = 0
  for (const space of text.matchAll(/\s{2,}/gu)) {
    const index = space.index - removed
    if (index >= bound) break
    const difference = space[0].length - 1
    if (index < best) startIndex += difference
    endIndex += difference
    removed += difference
  }

  let offset = 0
  const range = document.createRange()
  for (const node of nodes) {
    const next = offset + node.length
    if (offset <= startIndex && startIndex < next) range.setStart(node, startIndex - offset)
    if (offset < endIndex && endIndex <= next) {
      range.setEnd(node, endIndex - offset)
      return range
    }
    offset = next
  }
  return null
}
