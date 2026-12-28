<script setup lang="ts">
import { Menu, X } from 'lucide-vue-next'
import CommunityPanel from '../../features/annotation/CommunityPanel.vue'
import type { Course } from '../../types/course'
import UiSegmentedControl from '../ui/UiSegmentedControl.vue'

defineProps<{
  course: Course
  isDesktop: boolean
  sidebarOpen: boolean
  activeLabel: string
  layoutMode: 'single' | 'double'
  contentElement: HTMLElement | null
}>()

const emit = defineEmits<{
  (e: 'toggleSidebar'): void
  (e: 'update:layoutMode', value: 'single' | 'double'): void
  (e: 'locateCurrent'): void
}>()

const LAYOUT_OPTIONS = [
  { value: 'single' as const, label: '单栏', title: '单栏阅读' },
  { value: 'double' as const, label: '双栏', title: '超宽屏双栏阅读' },
]
</script>

<template>
  <div class="course-topbar-bar course-topbar-component">
    <div class="course-topbar-inner">
      <div class="topbar-left">
        <button
          type="button"
          class="topbar-nav-btn"
          :aria-expanded="sidebarOpen"
          aria-controls="course-sidebar"
          @click="emit('toggleSidebar')"
        >
          <X v-if="sidebarOpen" :size="16" /><Menu v-else :size="16" />
          <span>目录</span>
        </button>
        <button
          type="button"
          class="topbar-locate"
          :title="activeLabel || course.shortName"
          @click="emit('locateCurrent')"
        >
          <span>{{ activeLabel || course.shortName }}</span>
        </button>
      </div>
      <div class="topbar-actions">
        <CommunityPanel :resource="'course/' + course.id" :source="contentElement" />
        <UiSegmentedControl
          class="layout-switch eds-layout-segmented"
          :model-value="layoutMode"
          :options="LAYOUT_OPTIONS"
          label="阅读栏数"
          @update:model-value="emit('update:layoutMode', $event)"
        />
      </div>
    </div>
  </div>
  <div class="course-topbar-spacer" aria-hidden="true"></div>
</template>

<style>
.course-topbar-component {
  background: var(--eds-sys-surface-glass) !important;
  border-bottom-color: var(--eds-sys-outline-subtle) !important;
}

.course-topbar-component .topbar-locate {
  border: 0;
  background: transparent;
  color: var(--eds-sys-on-surface-muted);
  font-size: 0.8rem;
  padding: 5px 10px;
  border-radius: var(--eds-ref-radius-sm);
  cursor: pointer;
}

.course-topbar-component .topbar-locate:hover {
  background: var(--eds-comp-toc-item-hover-bg);
  color: var(--eds-sys-on-surface);
}

@media (max-width: 1439px) {
  .layout-switch.eds-layout-segmented {
    display: none !important;
  }
}
</style>
