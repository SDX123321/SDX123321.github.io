<script setup lang="ts">
defineProps<{
  items: { term: string; meaning: string; example?: string }[]
}>()
</script>

<template>
  <div class="content-vocab eds-vocab-block eds-k-glossary">
    <span class="eds-vocab-lead">术语与例子</span>
    <span v-for="item in items" :key="item.term" class="eds-vocab-item">
      <strong>{{ item.term }}</strong>
      <span class="eds-vocab-zh">{{ item.meaning }}</span>
      <span v-if="item.example" class="eds-vocab-ex">例：{{ item.example }}</span>
    </span>
  </div>
</template>
