<script setup lang="ts">
import { Menu, X } from 'lucide-vue-next'
import CommunityPanel from '../../features/annotation/CommunityPanel.vue'
import type { Course } from '../../types/course'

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
</script>

<template>
  <div class="course-topbar-bar course-topbar-component">
    <div class="course-topbar-inner">
      <div class="topbar-left">
        <button
          v-if="!isDesktop"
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
        <CommunityPanel :resource="`course/${course.id}`" :source="contentElement" />
        <div class="layout-switch" role="group" aria-label="阅读栏数">
          <button
            type="button"
            :class="{ active: layoutMode === 'single' }"
            title="单栏阅读"
            @click="emit('update:layoutMode', 'single')"
          >
            单栏
          </button>
          <button
            type="button"
            :class="{ active: layoutMode === 'double' }"
            title="超宽屏双栏阅读"
            @click="emit('update:layoutMode', 'double')"
          >
            双栏
          </button>
        </div>
      </div>
    </div>
  </div>
  <div class="course-topbar-spacer" aria-hidden="true"></div>
</template>

<style>
.course-topbar-component .topbar-locate {
  border: 0;
  background: transparent;
  color: var(--color-muted);
  font-size: 0.8rem;
  padding: 4px 8px;
  border-radius: 7px;
  cursor: pointer;
}

.course-topbar-component .topbar-locate:hover {
  background: var(--color-paper-2);
  color: var(--color-ink);
}
</style>
