<script setup lang="ts">
withDefaults(
  defineProps<{
    label?: string
    tip?: string
    items?: string[]
  }>(),
  { label: '答题策略', tip: '', items: () => [] },
)
</script>

<template>
  <section class="content-rationale eds-k-rationale">
    <strong class="content-rationale-label">{{ label }}</strong>
    <ul v-if="items.length" class="content-rationale-list">
      <li v-for="(item, idx) in items" :key="idx" v-html="item"></li>
    </ul>
    <div v-else class="content-rationale-body">
      <slot />
    </div>
    <p v-if="tip" class="content-rationale-tip">{{ tip }}</p>
  </section>
</template>
