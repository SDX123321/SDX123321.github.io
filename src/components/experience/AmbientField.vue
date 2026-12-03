<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const root = ref<HTMLElement | null>(null)

function syncVisibility() {
  root.value?.classList.toggle('is-paused', document.hidden)
}

onMounted(() => {
  document.addEventListener('visibilitychange', syncVisibility)
  syncVisibility()
})

onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', syncVisibility)
})
</script>

<template>
  <div ref="root" class="ambient-field" aria-hidden="true">
    <span class="ambient-wash ambient-wash-amber" />
    <span class="ambient-wash ambient-wash-teal" />
    <span class="ambient-rule" />
    <span class="ambient-grain" />
  </div>
</template>
