<script setup lang="ts">
import { computed } from 'vue'
import { ArrowLeft, Moon, PanelLeftClose, PanelLeftOpen, Sun } from 'lucide-vue-next'
import CommunityPanel from '../../features/annotation/CommunityPanel.vue'
import type { Course } from '../../types/course'
import UiSegmentedControl from '../ui/UiSegmentedControl.vue'
import { UserRound } from 'lucide-vue-next'
import { useAuth } from '../../composables/useAuth'
import { useTheme } from '../../composables/useTheme'

const { isDark, toggleTheme } = useTheme()
const auth = useAuth()
const displayLabel = computed(() => auth.user?.displayName || auth.user?.username || '登录 / 注册')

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
        <div class="eds-nav-actions">
          <RouterLink class="topbar-back" to="/" title="返回全部课程" aria-label="返回全部课程">
            <ArrowLeft :size="15" aria-hidden="true" />
            <span class="topbar-back-text">全部课程</span>
          </RouterLink>
          <button
            type="button"
            class="topbar-nav-btn"
            :class="{ 'is-open': sidebarOpen }"
            :aria-expanded="sidebarOpen"
            aria-controls="course-sidebar"
            :title="sidebarOpen ? '收起课程目录' : '展开课程目录'"
            :aria-label="sidebarOpen ? '收起课程目录' : '展开课程目录'"
            @click="emit('toggleSidebar')"
          >
            <PanelLeftClose v-if="sidebarOpen" :size="15" aria-hidden="true" />
            <PanelLeftOpen v-else :size="15" aria-hidden="true" />
            <span>目录</span>
          </button>
        </div>
        <button
          type="button"
          class="topbar-locate"
          :title="`当前位置：${activeLabel || course.shortName}（点击定位）`"
          @click="emit('locateCurrent')"
        >
          <span>{{ activeLabel || course.shortName }}</span>
        </button>
      </div>
      <div class="topbar-actions">
        <button
          class="account-entry eds-account-entry course-topbar-account-btn"
          type="button"
          aria-haspopup="dialog"
          :title="auth.user ? '打开账号中心' : '登录或注册账号（用于同步进度与批注）'"
          @click="auth.accountOpen = true"
        >
          <UserRound :size="15" aria-hidden="true" />
          <span>{{ displayLabel }}</span>
        </button>
        <CommunityPanel :resource="'course/' + course.id" :source="contentElement" />
        <UiSegmentedControl
          class="layout-switch eds-layout-segmented"
          :model-value="layoutMode"
          :options="LAYOUT_OPTIONS"
          label="阅读栏数"
          @update:model-value="emit('update:layoutMode', $event)"
        />
        <button
          class="eds-topbar-theme-btn"
          type="button"
          :aria-label="isDark ? '切换到浅色模式' : '切换到深色模式'"
          :title="isDark ? '切换到浅色模式' : '切换到深色模式'"
          @click="toggleTheme"
        >
          <Sun v-if="isDark" :size="16" /><Moon v-else :size="16" />
        </button>
      </div>
    </div>
  </div>
  <div class="course-topbar-spacer" aria-hidden="true"></div>
</template>

<style>
.course-topbar-component {
  background: var(--eds-sys-surface-glass) !important;
  border-bottom: 0 !important;
  backdrop-filter: blur(14px);
}

.eds-nav-actions {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px;
  border-radius: var(--eds-ref-radius-md);
  background: var(--eds-sys-surface-sunken);
  flex: 0 0 auto;
}

.course-topbar-component .topbar-back {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-height: 30px;
  padding: 4px 10px !important;
  border: 0 !important;
  border-radius: var(--eds-ref-radius-sm) !important;
  background: transparent !important;
  box-shadow: none !important;
  color: var(--eds-sys-on-surface-secondary) !important;
  font-size: 0.76rem !important;
  font-weight: 600 !important;
  line-height: 1.2 !important;
  text-decoration: none !important;
  white-space: nowrap;
  cursor: pointer;
  transition:
    background-color var(--eds-ref-duration-fast) var(--eds-ref-ease-standard),
    color var(--eds-ref-duration-fast) var(--eds-ref-ease-standard);
}

.course-topbar-component .topbar-back:hover {
  background: var(--eds-sys-surface-elevated) !important;
  color: var(--eds-sys-on-surface) !important;
}

.course-topbar-component .topbar-nav-btn {
  display: inline-flex !important;
  align-items: center;
  gap: 5px;
  min-height: 30px;
  padding: 4px 10px !important;
  border: 0 !important;
  border-radius: var(--eds-ref-radius-sm) !important;
  background: transparent !important;
  box-shadow: none !important;
  color: var(--eds-sys-on-surface-secondary) !important;
  font-size: 0.76rem !important;
  font-weight: 600 !important;
  white-space: nowrap;
}

.course-topbar-component .topbar-nav-btn:hover,
.course-topbar-component .topbar-nav-btn.is-open {
  background: var(--eds-sys-surface-elevated) !important;
  color: var(--eds-sys-primary-ink) !important;
}

.course-topbar-component .topbar-locate {
  border: 0 !important;
  background: transparent !important;
  box-shadow: none !important;
  color: var(--eds-sys-on-surface-muted) !important;
  font-size: 0.8rem !important;
  font-weight: 500 !important;
  padding: 5px 10px !important;
  margin-left: 4px;
  border-radius: var(--eds-ref-radius-sm) !important;
  text-align: left;
  cursor: pointer;
  min-width: 0;
}

.course-topbar-component .topbar-locate::before {
  content: '';
  display: inline-block;
  width: 1px;
  height: 13px;
  margin-right: 10px;
  vertical-align: -2px;
  background: var(--eds-sys-outline);
}

.course-topbar-component .topbar-locate:hover {
  color: var(--eds-sys-on-surface) !important;
}

@media (max-width: 1439px) {
  .layout-switch.eds-layout-segmented {
    display: none !important;
  }
}

@media (max-width: 768px) {
  .topbar-back-text {
    display: none;
  }

  .course-topbar-component .topbar-back {
    padding: 4px 8px !important;
  }
}

.eds-topbar-theme-btn {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border: 0;
  border-radius: var(--eds-ref-radius-sm);
  background: var(--eds-sys-surface-sunken);
  color: var(--eds-sys-on-surface-secondary);
  cursor: pointer;
}

.eds-topbar-theme-btn:hover {
  background: var(--eds-sys-primary-container);
  color: var(--eds-sys-primary-ink);
}
</style>
