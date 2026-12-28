<script setup lang="ts">
import { ListTree, X } from 'lucide-vue-next'
import UiIconButton from './UiIconButton.vue'

const model = defineModel<string>({ required: true })

defineProps<{
  placeholder?: string
  label?: string
}>()
</script>

<template>
  <div class="eds-filter-input">
    <ListTree :size="14" aria-hidden="true" class="eds-filter-leading" />
    <input
      v-model="model"
      type="search"
      :placeholder="placeholder ?? '筛选…'"
      :aria-label="label ?? placeholder ?? '筛选'"
    />
    <UiIconButton v-if="model" label="清空筛选" size="sm" @click="model = ''">
      <X :size="13" />
    </UiIconButton>
  </div>
</template>

<style>
.eds-filter-input {
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 34px;
  padding: 0 6px 0 10px;
  border-radius: var(--eds-ref-radius-sm);
  background: var(--eds-sys-surface-sunken);
  color: var(--eds-sys-on-surface-muted);
  transition: box-shadow var(--eds-ref-duration-fast) var(--eds-ref-ease-standard);
}

.eds-filter-input:focus-within {
  box-shadow: 0 0 0 3px var(--eds-sys-focus-ring);
}

.eds-filter-leading {
  flex: 0 0 auto;
  opacity: 0.8;
}

.eds-filter-input input {
  flex: 1 1 auto;
  min-width: 0;
  border: 0;
  background: transparent;
  color: var(--eds-sys-on-surface);
  font-size: 0.76rem;
  outline: none;
}

.eds-filter-input input::placeholder {
  color: var(--eds-sys-on-surface-faint);
}

.eds-filter-input input::-webkit-search-cancel-button {
  display: none;
}
</style>
