declare module 'katex/contrib/auto-render' {
  import type { KatexOptions } from 'katex'

  type AutoRenderOptions = KatexOptions & {
    delimiters: { left: string; right: string; display: boolean }[]
    ignoredClasses?: string[]
    ignoredTags?: string[]
  }

  export default function renderMathInElement(
    element: HTMLElement,
    options: AutoRenderOptions,
  ): void
}
