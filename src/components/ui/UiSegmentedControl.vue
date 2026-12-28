<script setup lang="ts" generic="T extends string | number">
defineProps<{
  modelValue: T
  options: readonly { value: T; label: string; title?: string }[]
  label: string
}>()

const emit = defineEmits<{ (e: 'update:modelValue', value: T): void }>()
</script>

<template>
  <div class="eds-segmented" role="group" :aria-label="label">
    <button
      v-for="option in options"
      :key="String(option.value)"
      type="button"
      :title="option.title ?? option.label"
      :class="{ active: modelValue === option.value }"
      :aria-pressed="modelValue === option.value"
      @click="emit('update:modelValue', option.value)"
    >
      {{ option.label }}
    </button>
  </div>
</template>

<style>
.eds-segmented {
  display: inline-flex;
  padding: 2px;
  border: 0;
  border-radius: var(--eds-radius-ui, 8px);
  background: var(--eds-sys-surface-sunken);
  gap: 2px;
}

.eds-segmented button {
  padding: 4px 10px;
  border: 0;
  border-radius: var(--eds-ref-radius-xs);
  background: transparent;
  color: var(--eds-sys-on-surface-muted);
  font-size: 0.72rem;
  font-weight: 600;
  cursor: pointer;
  transition:
    background-color var(--eds-ref-duration-fast) var(--eds-ref-ease-standard),
    color var(--eds-ref-duration-fast) var(--eds-ref-ease-standard);
}

.eds-segmented button:hover {
  color: var(--eds-sys-on-surface);
}

.eds-segmented button.active {
  background: var(--eds-sys-surface-elevated);
  color: var(--eds-sys-primary-ink);
}
</style>
