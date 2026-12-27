const mathPattern = /\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|(^|[^\\$])\$[^\n$]+?\$/
const delimiters = [
  { left: '$$', right: '$$', display: true },
  { left: '\\[', right: '\\]', display: true },
  { left: '\\(', right: '\\)', display: false },
  { left: '$', right: '$', display: false },
]

let renderer: Promise<(typeof import('katex/contrib/auto-render'))['default']> | undefined

export function hasLatex(text: string) {
  return mathPattern.test(text)
}

export async function renderLatex(element: HTMLElement, isCurrent = () => true) {
  if (!hasLatex(element.textContent ?? '')) return
  renderer ??= Promise.all([
    import('katex/contrib/auto-render'),
    import('katex/dist/katex.min.css'),
  ])
    .then(([module]) => module.default)
    .catch((error) => {
      renderer = undefined
      throw error
    })
  const render = await renderer
  if (!isCurrent()) return
  render(element, {
    delimiters,
    ignoredClasses: ['katex', 'katex-display', 'MathJax', 'code-block', 'lucide'],
    ignoredTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code', 'option', 'svg'],
    throwOnError: false,
    trust: false,
    strict: 'ignore',
    maxSize: 20,
  })
  element.dataset.mathRendered = 'true'
}
