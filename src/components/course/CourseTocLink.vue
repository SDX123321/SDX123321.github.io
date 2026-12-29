<script setup lang="ts">
import { computed } from 'vue'
import { formatNavLabel } from '../../lib/courseNavBuilder'

const props = withDefaults(
  defineProps<{
    id: string
    label: string
    variant?: 'top' | 'sub' | 'leaf'
    active?: boolean
    peer?: boolean
    current?: boolean
    hasActiveChild?: boolean
  }>(),
  { variant: 'sub', active: false, peer: false, current: false, hasActiveChild: false },
)

const emit = defineEmits<{ (e: 'navigate', id: string): void }>()

const cleanLabel = computed(() => formatNavLabel(props.label))
</script>

<template>
  <button
    type="button"
    :class="[
      variant === 'top' ? 'nav-link' : variant === 'leaf' ? 'nav-leaf' : 'nav-sublink',
      { active, 'active-peer': peer, 'has-active-child': hasActiveChild },
    ]"
    :aria-current="current ? 'location' : undefined"
    :title="cleanLabel"
    :data-toc-id="id"
    @click="emit('navigate', id)"
  >
    <span>{{ cleanLabel }}</span>
  </button>
</template>
