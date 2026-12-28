<script setup lang="ts">
defineProps<{ text: string; tone?: 'primary' | 'muted' }>()
</script>

<template>
  <span class="content-tag eds-k-inline-tag" :data-tone="tone ?? 'muted'">{{ text }}</span>
</template>
