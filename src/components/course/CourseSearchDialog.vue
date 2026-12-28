<script setup lang="ts">
import { Search, CornerDownLeft } from 'lucide-vue-next'
import UiDialog from '../ui/UiDialog.vue'

const query = defineModel<string>('query', { required: true })

defineProps<{ open: boolean }>()
const emit = defineEmits<{ (e: 'close'): void; (e: 'submit'): void }>()
</script>

<template>
  <UiDialog :open="open" label="" max-width="600px" @close="emit('close')">
    <form class="eds-page-search" role="search" @submit.prevent="emit('submit')">
      <Search :size="19" class="eds-page-search-icon" />
      <label class="sr-only" for="page-search">在当前课程内搜索</label>
      <input
        id="page-search"
        v-model="query"
        autofocus
        type="search"
        placeholder="搜索当前课程中的知识点、公式或题目…"
      />
      <button type="submit" class="eds-page-search-submit" aria-label="搜索">
        <CornerDownLeft :size="15" />
        <span>定位</span>
      </button>
    </form>
  </UiDialog>
</template>

<style>
.eds-page-search {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border-radius: var(--eds-ref-radius-md);
  background: var(--eds-sys-surface-sunken);
  color: var(--eds-sys-on-surface-muted);
}

.eds-page-search:focus-within {
  box-shadow: 0 0 0 3px var(--eds-sys-focus-ring);
}

.eds-page-search-icon {
  flex: 0 0 auto;
}

.eds-page-search input {
  flex: 1 1 auto;
  min-width: 0;
  border: 0;
  background: transparent;
  color: var(--eds-sys-on-surface);
  font-size: 0.9rem;
  outline: none;
}

.eds-page-search input::-webkit-search-cancel-button {
  display: none;
}

.eds-page-search-submit {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 6px 11px;
  border: 0;
  border-radius: var(--eds-ref-radius-sm);
  background: var(--eds-sys-primary-container);
  color: var(--eds-sys-primary-ink);
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
}
</style>
