<script setup lang="ts">
withDefaults(
  defineProps<{
    label: string
    size?: 'sm' | 'md'
    active?: boolean
  }>(),
  { size: 'md', active: false },
)
</script>

<template>
  <button
    type="button"
    class="eds-icon-btn"
    :class="[`is-${size}`, { 'is-active': active }]"
    :aria-label="label"
    :title="label"
  >
    <slot />
  </button>
</template>

<style>
.eds-icon-btn {
  display: inline-grid;
  place-items: center;
  border: 0;
  border-radius: var(--eds-radius-ui, 8px);
  background: transparent;
  color: var(--eds-sys-on-surface-muted);
  cursor: pointer;
  transition:
    background-color var(--eds-ref-duration-fast) var(--eds-ref-ease-standard),
    color var(--eds-ref-duration-fast) var(--eds-ref-ease-standard);
}

.eds-icon-btn.is-md {
  width: 32px;
  height: 32px;
}

.eds-icon-btn.is-sm {
  width: 28px;
  height: 28px;
}

.eds-icon-btn:hover {
  background: var(--eds-comp-toc-item-hover-bg);
  color: var(--eds-sys-on-surface);
}

.eds-icon-btn.is-active {
  background: var(--eds-sys-primary-container);
  color: var(--eds-sys-primary-ink);
}

.eds-icon-btn:focus-visible {
  outline: 3px solid var(--eds-sys-focus-ring);
  outline-offset: 1px;
}
</style>
