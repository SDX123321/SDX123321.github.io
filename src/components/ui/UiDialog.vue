<script setup lang="ts">
import { watch, nextTick, ref } from 'vue'
import { X } from 'lucide-vue-next'
import UiIconButton from './UiIconButton.vue'

const props = defineProps<{
  open: boolean
  label: string
  maxWidth?: string
}>()

const emit = defineEmits<{ (e: 'close'): void }>()
const panel = ref<HTMLElement | null>(null)

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.stopPropagation()
    emit('close')
  }
}

watch(
  () => props.open,
  async (open) => {
    if (open) {
      await nextTick()
      panel.value?.querySelector<HTMLElement>('input, button, [tabindex]')?.focus()
    }
  },
)
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="eds-dialog-backdrop" @click.self="emit('close')" @keydown="onKeydown">
      <div
        ref="panel"
        class="eds-dialog"
        role="dialog"
        aria-modal="true"
        :aria-label="label"
        :style="maxWidth ? { maxWidth } : undefined"
      >
        <div v-if="label" class="eds-dialog-head">
          <strong>{{ label }}</strong>
          <UiIconButton label="关闭" size="sm" @click="emit('close')">
            <X :size="17" />
          </UiIconButton>
        </div>
        <div class="eds-dialog-body" :class="{ 'no-head': !label }">
          <slot />
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style>
.eds-dialog-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1200;
  display: grid;
  place-items: start center;
  padding-top: 14vh;
  background: var(--eds-sys-backdrop);
}

.eds-dialog {
  width: min(92vw, 560px);
  border: 0;
  border-radius: var(--eds-comp-dialog-radius);
  background: var(--eds-sys-surface-elevated);
  box-shadow: var(--eds-sys-shadow-float);
  color: var(--eds-sys-on-surface);
  overflow: hidden;
}

.eds-dialog-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px 8px;
  font-size: 0.85rem;
}

.eds-dialog-body {
  padding: 6px 16px 16px;
}

.eds-dialog-body.no-head {
  padding-top: 14px;
}
</style>
