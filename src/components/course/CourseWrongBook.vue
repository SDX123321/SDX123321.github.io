<script setup lang="ts">
import { ref } from 'vue'
import { BookX, X, Trash2 } from 'lucide-vue-next'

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
    aria-controls="wrong-book-panel"
    aria-label="打开错题本"
    @click="open = !open"
  >
    <BookX :size="19" /><span v-if="items.length">{{ items.length }}</span>
  </button>
  <aside v-if="open" id="wrong-book-panel" class="wrong-book-panel" aria-label="错题本">
    <div class="wrong-book-heading">
      <div>
        <small>复习工具 · {{ pageLabel }}</small>
        <h2>错题本</h2>
      </div>
      <button type="button" aria-label="关闭错题本" @click="open = false">
        <X :size="18" />
      </button>
    </div>
    <div v-if="items.length" class="wrong-book-list">
      <article v-for="(item, index) in [...items].reverse()" :key="`${item.time}-${index}`">
        <small>{{ item.page }}</small><strong>{{ item.question }}</strong>
        <p><span>你的答案</span>{{ item.userAnswer || '未记录' }}</p>
        <p class="correct-answer"><span>正确答案</span>{{ item.correctAnswer }}</p>
      </article>
    </div>
    <div v-else class="wrong-book-empty">
      <BookX :size="28" />
      <p>还没有错题记录</p>
      <span>课程自测中的错误答案会自动收录在这里。</span>
    </div>
    <button v-if="items.length" class="clear-wrong-book" type="button" @click="emit('clear')">
      <Trash2 :size="16" />清空错题本
    </button>
  </aside>
</template>
