<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { Check, ChevronDown, Search } from 'lucide-vue-next'

export interface SelectMenuOption {
  value: string
  label: string
  meta?: string
  keywords?: string
}

const props = defineProps<{
  modelValue: string
  options: readonly SelectMenuOption[]
  label: string
  placeholder?: string
}>()

const emit = defineEmits<{ (e: 'update:modelValue', value: string): void }>()

const open = ref(false)
const filterText = ref('')
const rootEl = ref<HTMLElement | null>(null)
const searchEl = ref<HTMLInputElement | null>(null)
const optionEls = ref<HTMLElement[]>([])

const selected = computed(
  () => props.options.find((option) => option.value === props.modelValue) ?? props.options[0],
)

const showSearch = computed(() => props.options.length > 7)

const visibleOptions = computed(() => {
  const q = filterText.value.trim().toLocaleLowerCase('zh-CN')
  if (!q) return props.options
  return props.options.filter((option) =>
    `${option.label} ${option.meta ?? ''} ${option.keywords ?? ''}`
      .toLocaleLowerCase('zh-CN')
      .includes(q),
  )
})

async function toggleOpen() {
  open.value = !open.value
  if (open.value) {
    filterText.value = ''
    await nextTick()
    searchEl.value?.focus()
  }
}

function choose(value: string) {
  emit('update:modelValue', value)
  open.value = false
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    open.value = false
    return
  }
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault()
    const items = optionEls.value.filter((el) => el?.offsetParent !== null)
    if (!items.length) return
    const idx = items.indexOf(document.activeElement as HTMLElement)
    const nextIdx =
      event.key === 'ArrowDown' ? (idx + 1) % items.length : (idx <= 0 ? items.length : idx) - 1
    items[nextIdx]?.focus()
  }
}

function onDocClick(event: MouseEvent) {
  if (rootEl.value && !rootEl.value.contains(event.target as Node)) open.value = false
}

onMounted(() => document.addEventListener('click', onDocClick, true))
onBeforeUnmount(() => document.removeEventListener('click', onDocClick, true))
</script>

<template>
  <div ref="rootEl" class="ui-select-menu" :class="{ 'is-open': open }">
    <button
      type="button"
      class="ui-select-trigger"
      :aria-label="label"
      :aria-expanded="open"
      aria-haspopup="listbox"
      @click="toggleOpen"
    >
      <span class="ui-select-value">{{ selected?.label || placeholder || '请选择' }}</span>
      <ChevronDown :size="15" class="ui-select-caret" aria-hidden="true" />
    </button>
    <div
      v-if="open"
      class="ui-select-dropdown"
      role="listbox"
      :aria-label="label"
      @keydown="onKeydown"
    >
      <div v-if="showSearch" class="ui-select-search">
        <Search :size="13" aria-hidden="true" />
        <input
          ref="searchEl"
          v-model="filterText"
          type="search"
          placeholder="筛选选项…"
          :aria-label="`${label}筛选`"
        />
      </div>
      <div class="ui-select-options">
        <button
          v-for="option in visibleOptions"
          :key="option.value"
          ref="optionEls"
          type="button"
          role="option"
          :aria-selected="option.value === modelValue"
          class="ui-select-option"
          :class="{ active: option.value === modelValue }"
          @click="choose(option.value)"
        >
          <span class="ui-select-option-copy">
            <span class="ui-select-option-label">{{ option.label }}</span>
            <small v-if="option.meta" class="ui-select-option-meta">{{ option.meta }}</small>
          </span>
          <Check
            v-if="option.value === modelValue"
            :size="14"
            class="ui-select-check"
            aria-hidden="true"
          />
        </button>
        <p v-if="!visibleOptions.length" class="ui-select-empty">没有匹配选项</p>
      </div>
    </div>
  </div>
</template>

<style>
.ui-select-menu {
  position: relative;
  width: 100%;
  min-width: 0;
}

.ui-select-trigger {
  width: 100%;
  min-height: 42px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 0 12px 0 13px;
  border: 1px solid var(--color-rule, var(--eds-sys-outline)) !important;
  border-radius: 8px;
  background: var(--color-paper-2, var(--eds-sys-surface-elevated)) !important;
  color: var(--color-ink, var(--eds-sys-on-surface)) !important;
  font: inherit;
  font-size: 0.86rem;
  cursor: pointer;
  transition:
    border-color 150ms ease,
    box-shadow 150ms ease;
}

.ui-select-trigger:hover,
.ui-select-menu.is-open .ui-select-trigger {
  border-color: var(--color-accent, var(--eds-sys-primary)) !important;
}

.ui-select-menu.is-open .ui-select-trigger {
  box-shadow: 0 0 0 3px
    color-mix(in srgb, var(--color-accent, var(--eds-sys-primary)) 13%, transparent);
}

.ui-select-value {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ui-select-caret {
  flex: none;
  color: var(--color-muted, var(--eds-sys-on-surface-muted));
  transition: transform 160ms ease;
}

.ui-select-menu.is-open .ui-select-caret {
  transform: rotate(180deg);
}

.ui-select-dropdown {
  position: absolute;
  z-index: 90;
  top: calc(100% + 6px);
  left: 0;
  right: 0;
  min-width: 210px;
  padding: 6px;
  border: 1px solid var(--color-rule, var(--eds-sys-outline)) !important;
  border-radius: 10px;
  background: var(--color-paper-2, var(--eds-sys-surface-elevated)) !important;
  box-shadow: var(--eds-sys-shadow-float, 0 14px 34px rgb(0 0 0 / 0.12));
}

.ui-select-search {
  display: flex;
  align-items: center;
  gap: 7px;
  margin-bottom: 5px;
  padding: 6px 8px;
  border-radius: 6px;
  background: var(--color-paper, var(--eds-sys-surface-sunken));
  color: var(--color-muted, var(--eds-sys-on-surface-muted));
}

.ui-select-search input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--color-ink, var(--eds-sys-on-surface));
  font-size: 0.8rem;
}

.ui-select-options {
  max-height: 264px;
  overflow-y: auto;
  scrollbar-width: thin;
}

.ui-select-option {
  width: 100%;
  min-height: 36px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 7px 10px;
  border: 0 !important;
  border-radius: 6px;
  background: transparent !important;
  color: var(--color-ink-2, var(--eds-sys-on-surface-secondary)) !important;
  font: inherit;
  font-size: 0.83rem;
  text-align: left;
  cursor: pointer;
}

.ui-select-option:hover {
  background: color-mix(
    in srgb,
    var(--color-accent, var(--eds-sys-primary)) 8%,
    transparent
  ) !important;
}

.ui-select-option.active {
  background: color-mix(
    in srgb,
    var(--color-accent, var(--eds-sys-primary)) 12%,
    transparent
  ) !important;
  color: var(--color-accent-strong, var(--eds-sys-primary-ink)) !important;
  font-weight: 600;
}

.ui-select-option-copy {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.ui-select-option-meta {
  font-size: 0.72rem;
  font-weight: 400;
  color: var(--color-muted, var(--eds-sys-on-surface-muted));
}

.ui-select-check {
  flex: none;
  color: var(--color-accent, var(--eds-sys-primary));
}

.ui-select-empty {
  margin: 8px 6px;
  color: var(--color-muted, var(--eds-sys-on-surface-muted));
  font-size: 0.8rem;
  text-align: center;
}
</style>
