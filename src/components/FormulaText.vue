<script setup lang="ts">
import { ref, watch } from 'vue'
import { renderLatex } from '../lib/renderLatex'

const props = defineProps<{ text: string }>()
const output = ref<HTMLElement>()

watch(
  [output, () => props.text],
  ([element, text], _, onCleanup) => {
    if (!element) return
    let current = true
    onCleanup(() => {
      current = false
    })
    element.textContent = text
    void renderLatex(element, () => current).catch(() => undefined)
  },
  { flush: 'post' },
)
</script>

<template>
  <div ref="output" class="formula-text"></div>
</template>

<style scoped>
.formula-text {
  min-width: 0;
  white-space: pre-wrap;
}
</style>
