import { prefersReducedMotion } from './useBootIntro'

let observer: IntersectionObserver | null = null

function getObserver() {
  if (observer) return observer
  observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return
        const element = entry.target as HTMLElement
        element.classList.add('is-revealed')
        observer?.unobserve(element)
      })
    },
    { threshold: 0.01, rootMargin: '320px 0px 160px 0px' },
  )
  return observer
}

export function observeReveals(root: ParentNode, selector = '[data-reveal]') {
  const elements = [...root.querySelectorAll<HTMLElement>(selector)]

  if (prefersReducedMotion() || typeof IntersectionObserver === 'undefined') {
    elements.forEach((element) => element.classList.add('is-revealed'))
    return elements
  }

  const revealObserver = getObserver()
  elements.forEach((element, index) => {
    element.classList.add('reveal-target')
    const delay = Number(element.dataset.revealDelay ?? index * 45)
    element.style.setProperty('--reveal-delay', `${delay}ms`)
    revealObserver.observe(element)
  })
  return elements
}

export function unobserveReveals(elements: HTMLElement[]) {
  elements.forEach((element) => observer?.unobserve(element))
}
