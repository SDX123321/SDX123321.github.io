<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import {
  announceIntroReady,
  markBootIntroSeen,
  prefersReducedMotion,
} from '../../composables/useBootIntro'

const emit = defineEmits<{ complete: [] }>()
const root = ref<HTMLElement | null>(null)
const visible = ref(true)
let finished = false
let cleanupAnimation: (() => void) | null = null
let safetyTimer = 0

const slices = [0, 1, 2, 3, 4]

function complete() {
  if (finished) return
  finished = true
  cleanupAnimation?.()
  cleanupAnimation = null
  window.clearTimeout(safetyTimer)
  visible.value = false
  announceIntroReady()
  emit('complete')
}

function skip(event: KeyboardEvent) {
  if (event.key === 'Tab' || event.altKey || event.ctrlKey || event.metaKey) return
  if (event.key.length === 1 || event.key === 'Escape' || event.key === 'Enter') {
    event.preventDefault()
    complete()
  }
}

onMounted(async () => {
  if (prefersReducedMotion()) {
    complete()
    return
  }

  markBootIntroSeen()
  window.addEventListener('keydown', skip)
  safetyTimer = window.setTimeout(complete, 1550)

  try {
    const [{ gsap }, { SplitText }] = await Promise.all([import('gsap'), import('gsap/SplitText')])
    const element = root.value
    if (!element || finished) return

    const word = element.querySelector<HTMLElement>('[data-boot-word]')
    const mark = element.querySelector<HTMLElement>('[data-boot-mark]')
    const meta = element.querySelector<HTMLElement>('[data-boot-meta]')
    const shards = [...element.querySelectorAll<HTMLElement>('[data-boot-slice]')]
    if (!word || !mark) {
      complete()
      return
    }

    const split = new SplitText(word.querySelectorAll('[data-boot-line]'), {
      type: 'chars',
      charsClass: 'boot-char',
    })
    const timeline = gsap.timeline({
      defaults: { ease: 'expo.out' },
      onComplete: complete,
    })

    timeline
      .fromTo(mark, { opacity: 0, scale: 0.72 }, { opacity: 1, scale: 1, duration: 0.34 })
      .fromTo(
        shards,
        {
          opacity: 0,
          x: (index: number) => (index % 2 ? 26 : -22),
          y: (index: number) => (index - 2) * 15,
        },
        {
          opacity: 1,
          x: 0,
          y: 0,
          duration: 0.52,
          stagger: { each: 0.025, from: 'center' },
        },
        0.08,
      )
      .from(split.chars, { yPercent: 45, opacity: 0, duration: 0.42, stagger: 0.018 }, 0.18)
      .fromTo(meta, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.25 }, 0.5)

    timeline.add(() => {
      const target = document.querySelector<HTMLElement>(
        '.home-brand, .hs-brand, .workspace-brand, .course-back',
      )
      if (!target) {
        gsap.to(element, { opacity: 0, duration: 0.24, ease: 'power2.out' })
        return
      }
      const from = word.getBoundingClientRect()
      const to = target.getBoundingClientRect()
      const scale = Math.max(0.1, Math.min(0.22, to.height / Math.max(from.height, 1)))
      gsap.to(word, {
        x: to.left + 6 - from.left,
        y: to.top + to.height / 2 - from.height / 2 - from.top,
        scale,
        opacity: 0,
        duration: 0.48,
        ease: 'expo.inOut',
      })
      gsap.to(meta, { opacity: 0, duration: 0.18 })
      gsap.to(element, { opacity: 0, duration: 0.3, delay: 0.1 })
    }, 0.88)

    cleanupAnimation = () => {
      timeline.kill()
      split.revert()
    }
  } catch {
    window.setTimeout(complete, 240)
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', skip)
  window.clearTimeout(safetyTimer)
  cleanupAnimation?.()
})
</script>

<template>
  <Transition name="boot-fade">
    <div v-if="visible" ref="root" class="boot-intro" aria-hidden="true">
      <div class="boot-intro-grid" />
      <span class="boot-intro-glow boot-intro-glow-amber" />
      <span class="boot-intro-glow boot-intro-glow-teal" />
      <div class="boot-scene">
        <div class="boot-mark" data-boot-mark>
          <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
            <path d="M17 12.5h25.5A5.5 5.5 0 0 1 48 18v33H22.5a5.5 5.5 0 0 1-5.5-5.5v-33Z" />
            <path d="M22.5 12.5V51M29 24h12M29 32h9" />
            <path d="M12 18v35l8-4.5" />
          </svg>
        </div>
        <div class="boot-word" data-boot-word>
          <div class="boot-line-row">
            <span v-for="slice in slices" :key="`top-${slice}`" data-boot-slice aria-hidden="true"
              >期末复习</span
            >
            <span class="boot-line-base" data-boot-line>期末复习</span>
          </div>
          <div class="boot-line-row boot-line-accent">
            <span
              v-for="slice in slices"
              :key="`bottom-${slice}`"
              data-boot-slice
              aria-hidden="true"
              >笔记</span
            >
            <span class="boot-line-base" data-boot-line>笔记</span>
          </div>
        </div>
        <p class="boot-meta" data-boot-meta>
          <span>REVIEW SYSTEM</span>
          <span>EMBERS / NOTES / PRACTICE</span>
        </p>
      </div>
      <span class="boot-skip">Esc / Enter 跳过</span>
    </div>
  </Transition>
</template>
