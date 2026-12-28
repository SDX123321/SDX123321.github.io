<script setup lang="ts">
import { ref } from 'vue'
import { BookX, Trash2 } from 'lucide-vue-next'
import UiDialog from '../ui/UiDialog.vue'

export interface WrongAnswer {
  page: string
  question: string
  userAnswer: string
  correctAnswer: string
  time: number
}

defineProps<{
  items: WrongAnswer[]
  pageLabel: string
}>()

const emit = defineEmits<{ (e: 'clear'): void }>()
const open = ref(false)

defineExpose({ open })
</script>

<template>
  <button
    class="wrong-book-button"
    type="button"
    :aria-expanded="open"
    aria-label="打开错题本"
    title="错题本"
    @click="open = !open"
  >
    <BookX :size="18" />
    <span v-if="items.length" class="eds-wrong-count">{{ items.length }}</span>
  </button>
  <UiDialog :open="open" :label="'错题本 · ' + pageLabel" max-width="560px" @close="open = false">
    <div v-if="items.length" class="wrong-book-list eds-wrong-list">
      <article v-for="(item, index) in [...items].reverse()" :key="item.time + '-' + index">
        <small>{{ item.page }}</small>
        <strong>{{ item.question }}</strong>
        <p><span>你的答案</span>{{ item.userAnswer || '未记录' }}</p>
        <p class="correct-answer"><span>正确答案</span>{{ item.correctAnswer }}</p>
      </article>
    </div>
    <div v-else class="wrong-book-empty">
      <BookX :size="26" />
      <p>还没有错题记录</p>
      <span>课程自测中的错误答案会自动收录在这里。</span>
    </div>
    <div v-if="items.length" class="eds-wrong-foot">
      <button type="button" class="eds-ghost-btn" @click="emit('clear')">
        <Trash2 :size="15" />清空错题本
      </button>
    </div>
  </UiDialog>
</template>

<style>
.eds-wrong-count {
  position: absolute;
  top: -4px;
  right: -6px;
  min-width: 17px;
  height: 17px;
  padding: 0 4px;
  border-radius: var(--eds-ref-radius-full);
  background: var(--eds-sys-primary);
  color: var(--eds-sys-surface-elevated);
  font-size: 0.64rem;
  font-weight: 700;
  line-height: 17px;
  text-align: center;
}

.wrong-book-button {
  position: fixed;
  right: 22px;
  bottom: 74px;
  z-index: 250;
  width: 38px;
  height: 38px;
  display: grid;
  place-items: center;
  border: 0 !important;
  border-radius: var(--eds-ref-radius-md) !important;
  background: var(--eds-sys-surface-elevated) !important;
  box-shadow: var(--eds-sys-shadow-float) !important;
  color: var(--eds-sys-on-surface-secondary);
  cursor: pointer;
}

.eds-wrong-list {
  display: grid;
  gap: 12px;
  max-height: 56vh;
  overflow-y: auto;
}

.eds-wrong-list article {
  padding-bottom: 12px;
  background: transparent !important;
  border: 0 !important;
  border-bottom: 1px solid var(--eds-sys-outline-subtle) !important;
  border-radius: 0 !important;
}

.eds-wrong-list article small {
  display: block;
  color: var(--eds-sys-on-surface-muted);
  font-size: 0.72rem;
}

.eds-wrong-list article strong {
  display: block;
  margin: 3px 0 6px;
  font-size: 0.88rem;
  color: var(--eds-sys-on-surface);
}

.eds-wrong-list article p {
  margin: 3px 0;
  font-size: 0.8rem;
}

.eds-wrong-list article p span {
  margin-right: 8px;
  color: var(--eds-sys-on-surface-muted);
  font-size: 0.74rem;
}

.eds-ghost-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-top: 14px;
  padding: 7px 12px;
  border: 0;
  border-radius: var(--eds-ref-radius-sm);
  background: var(--eds-sys-surface-sunken);
  color: var(--eds-sys-on-surface-secondary);
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
}
</style>
