import type { Directive } from 'vue'

interface GlowState {
  frame: number
  x: number
  y: number
  onMove: (event: PointerEvent) => void
  onLeave: () => void
}

const states = new WeakMap<HTMLElement, GlowState>()

function renderGlow(element: HTMLElement, state: GlowState) {
  state.frame = 0
  const rect = element.getBoundingClientRect()
  if (!rect.width || !rect.height) return
  const x = Math.max(0, Math.min(rect.width, state.x - rect.left))
  const y = Math.max(0, Math.min(rect.height, state.y - rect.top))
  element.style.setProperty('--glow-x', `${x}px`)
  element.style.setProperty('--glow-y', `${y}px`)
  element.style.setProperty('--glow-opacity', '1')
}

export const edgeGlowDirective: Directive<HTMLElement> = {
  mounted(element) {
    element.classList.add('edge-glow')
    const state: GlowState = {
      frame: 0,
      x: 0,
      y: 0,
      onMove(event) {
        if (event.pointerType === 'touch') return
        state.x = event.clientX
        state.y = event.clientY
        if (!state.frame) state.frame = requestAnimationFrame(() => renderGlow(element, state))
      },
      onLeave() {
        if (state.frame) cancelAnimationFrame(state.frame)
        state.frame = 0
        element.style.setProperty('--glow-opacity', '0')
      },
    }
    states.set(element, state)
    element.addEventListener('pointermove', state.onMove, { passive: true })
    element.addEventListener('pointerleave', state.onLeave, { passive: true })
    element.addEventListener('blur', state.onLeave)
  },
  unmounted(element) {
    const state = states.get(element)
    if (!state) return
    element.removeEventListener('pointermove', state.onMove)
    element.removeEventListener('pointerleave', state.onLeave)
    element.removeEventListener('blur', state.onLeave)
    if (state.frame) cancelAnimationFrame(state.frame)
    states.delete(element)
  },
}
