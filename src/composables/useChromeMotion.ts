import { onBeforeUnmount, onMounted } from 'vue'

export function useChromeMotion() {
  let frame = 0

  function update() {
    frame = 0
    document.documentElement.dataset.scrolled = String(window.scrollY > 10)
  }

  function schedule() {
    if (frame) return
    frame = requestAnimationFrame(update)
  }

  onMounted(() => {
    update()
    window.addEventListener('scroll', schedule, { passive: true })
  })

  onBeforeUnmount(() => {
    window.removeEventListener('scroll', schedule)
    if (frame) cancelAnimationFrame(frame)
  })
}
