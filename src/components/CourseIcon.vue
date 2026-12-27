<script setup lang="ts">
import {
  AudioLines,
  AudioWaveform,
  BookMarked,
  Boxes,
  ChartSpline,
  Code2,
  Cpu,
  Database,
  Flag,
  Image as ImageIcon,
  Landmark,
  Network,
  Radical,
  Waves,
} from 'lucide-vue-next'
import type { Component } from 'vue'
import type { Course } from '../types/course'

defineProps<{ name: Course['icon']; size?: number }>()
const icons: Record<string, Component> = {
  chart: ChartSpline,
  cpu: Cpu,
  network: Network,
  wave: Waves,
  book: BookMarked,
  sigma: Radical,
  landmark: Landmark,
  signal: AudioLines,
  library: Database,
  database: Database,
  code: Code2,
  graph: Network,
  cube: Boxes,
  formula: Radical,
  waveform: AudioWaveform,
  sine: AudioLines,
  brain: Boxes,
  image: ImageIcon,
  classics: Landmark,
  flag: Flag,
}
</script>

<template>
  <component :is="icons[name] || Database" :size="size ?? 22" aria-hidden="true" />
</template>
