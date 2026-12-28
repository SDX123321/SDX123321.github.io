<script setup lang="ts">
import { Search, X } from 'lucide-vue-next'

const query = defineModel<string>('query', { required: true })

defineProps<{ open: boolean }>()
const emit = defineEmits<{ (e: 'close'): void; (e: 'submit'): void }>()
</script>

<template>
  <div v-if="open" class="search-dialog-backdrop" @click.self="emit('close')">
    <form class="search-dialog" role="search" @submit.prevent="emit('submit')">
      <Search :size="20" />
      <label class="sr-only" for="page-search">在当前课程内搜索</label>
      <input id="page-search" v-model="query" autofocus type="search" placeholder="搜索当前课程…" />
      <button type="button" aria-label="关闭搜索" @click="emit('close')">
        <X :size="19" />
      </button>
    </form>
  </div>
</template>
