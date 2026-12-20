<script setup lang="ts">
defineProps<{ label: string }>()
</script>

<template>
  <div class="site-loading" role="status">
    <span class="site-loading__spinner" aria-hidden="true"></span>
    <span>{{ label }}</span>
  </div>
</template>
