<script setup lang="ts">
import { computed } from 'vue'
import { Search, X } from 'lucide-vue-next'
import type { NavLink } from '../../types/course'
import type { Course } from '../../types/course'
import { formatNavLabel } from '../../lib/courseNavBuilder'
import UiFilterInput from '../ui/UiFilterInput.vue'
import UiIconButton from '../ui/UiIconButton.vue'
import CourseTocGroup from './CourseTocGroup.vue'

const props = defineProps<{
  course: Course
  open: boolean
  isDesktop: boolean
  activeSection: string
  activeHeading: string
  activeLeafId?: string
  expandedLeaves?: Record<string, boolean>
  peerHeadingIds?: string[]
  navQuery: string
  expandedNav: Record<string, boolean>
}>()

const emit = defineEmits<{
  (e: 'update:navQuery', value: string): void
  (e: 'close'): void
  (e: 'openSearch'): void
  (e: 'navigate', id: string): void
  (e: 'toggleGroup', id: string): void
}>()

const queryModel = computed({
  get: () => props.navQuery,
  set: (value: string) => emit('update:navQuery', value),
})

const filteredNav = computed(() => {
  const q = props.navQuery.trim().toLowerCase()
  const nav = props.course.nav ?? []
  if (!q) return nav
  return nav
    .map((link) => {
      const matchedChildren = (link.children ?? [])
        .map((c) => {
          const leafMatches = (c.children ?? []).filter((l) =>
            (l.label + ' ' + c.label + ' ' + link.label).toLowerCase().includes(q),
          )
          const childMatch = (c.label + ' ' + link.id + ' ' + c.id).toLowerCase().includes(q)
          if (!childMatch && !leafMatches.length) return null
          return {
            ...c,
            children: childMatch ? c.children : leafMatches,
          }
        })
        .filter((c): c is NonNullable<typeof c> => Boolean(c))
      const selfMatch = (link.label + ' ' + (link.keywords ?? '') + ' ' + link.id)
        .toLowerCase()
        .includes(q)
      if (!selfMatch && !matchedChildren.length) return null
      return {
        ...link,
        children: selfMatch || !matchedChildren.length ? link.children : matchedChildren,
      } as NavLink
    })
    .filter((link): link is NavLink => Boolean(link))
})
</script>

<template>
  <aside
    v-show="open"
    id="course-sidebar"
    class="course-sidebar course-toc-sidebar"
    :class="{ 'is-desktop': isDesktop, open }"
    aria-label="课程目录"
  >
    <div class="toc-header">
      <span class="toc-header-label">课程目录</span>
      <UiIconButton v-if="!isDesktop" label="收起目录" size="sm" @click="emit('close')">
        <X :size="17" />
      </UiIconButton>
    </div>
    <div class="toc-course-info">
      <strong>{{ formatNavLabel(course.name) }}</strong>
      <span>{{ course.description }}</span>
    </div>
    <div class="sidebar-tools">
      <button type="button" @click="emit('openSearch')">
        <Search :size="15" />页内搜索<kbd>Ctrl F</kbd>
      </button>
    </div>
    <div v-if="course.nav.length > 4" class="nav-filter">
      <UiFilterInput v-model="queryModel" placeholder="筛选章节或考点…" label="筛选目录" />
    </div>
    <nav class="chapter-nav toc-nav-list" aria-label="章节目录">
      <p v-if="!filteredNav.length" class="toc-empty">没有匹配的章节</p>
      <CourseTocGroup
        v-for="link in filteredNav"
        :key="link.id"
        :link="link"
        :expanded="Boolean(expandedNav[link.id])"
        :force-open="Boolean(navQuery.trim())"
        :active-section="activeSection"
        :active-heading="activeHeading"
        :active-leaf-id="activeLeafId"
        :expanded-leaves="expandedLeaves"
        :peer-heading-ids="peerHeadingIds"
        @navigate="emit('navigate', $event)"
        @toggle-group="emit('toggleGroup', $event)"
      />
    </nav>
    <slot name="footer" />
  </aside>
</template>

<style>
/* EDS-backed TOC styles: background fill shows current section, zero left bars/brackets */
.course-toc-sidebar {
  font-family: var(--eds-ref-font-sans);
}

.course-toc-sidebar .toc-empty {
  padding: 12px 8px;
  color: var(--eds-sys-on-surface-muted);
  font-size: 0.78rem;
}

.course-toc-sidebar .nav-link,
.course-toc-sidebar .nav-sublink {
  border: 0 !important;
  border-left: 0 !important;
  box-shadow: none !important;
  background-color: transparent !important;
  color: var(--eds-sys-on-surface-secondary) !important;
  transition:
    background-color var(--eds-ref-duration-fast) var(--eds-ref-ease-standard),
    color var(--eds-ref-duration-fast) var(--eds-ref-ease-standard);
}

.course-toc-sidebar .nav-link:hover,
.course-toc-sidebar .nav-sublink:hover {
  background-color: var(--eds-comp-toc-item-hover-bg) !important;
  color: var(--eds-sys-on-surface) !important;
}

.course-toc-sidebar .nav-link.active,
html .course-shell .course-toc-sidebar .chapter-nav button.nav-link.active {
  background-color: var(--eds-comp-toc-active-bg) !important;
  box-shadow: none !important;
  border: 0 !important;
  border-left: 0 !important;
  color: var(--eds-comp-toc-active-ink) !important;
  font-weight: 700 !important;
  border-radius: var(--eds-comp-toc-item-radius) !important;
}

.course-toc-sidebar .nav-sublink.active,
html .course-shell .course-toc-sidebar .chapter-nav button.nav-sublink.active {
  background-color: var(--eds-comp-toc-active-bg) !important;
  background-image: none !important;
  box-shadow: none !important;
  border: 0 !important;
  border-left: 0 !important;
  color: var(--eds-comp-toc-active-ink) !important;
  font-weight: 700 !important;
  border-radius: var(--eds-comp-toc-item-radius) !important;
}

.course-toc-sidebar .nav-link.has-active-child {
  font-weight: 650;
}

.course-toc-sidebar .nav-children {
  margin-left: var(--eds-comp-toc-child-indent) !important;
  padding-left: 6px !important;
  border-left: 0 !important;
  background-image: linear-gradient(var(--eds-sys-outline-subtle), var(--eds-sys-outline-subtle));
  background-position: left 0;
  background-size: 1px 100%;
  background-repeat: no-repeat;
  background-origin: content-box;
}

.course-toc-sidebar .nav-toggle {
  border: 0;
  background: transparent;
  color: var(--eds-sys-on-surface-muted);
}

.course-toc-sidebar .toc-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 4px 8px 12px;
  border-bottom: 1px solid var(--eds-sys-outline-subtle);
  margin-bottom: 10px;
}

.course-toc-sidebar .toc-header-label {
  font-size: 0.78rem;
  font-weight: 700;
  color: var(--eds-sys-on-surface-muted);
}

.course-toc-sidebar .toc-course-info {
  padding: 8px 8px 4px;
}

.course-toc-sidebar .toc-course-info strong {
  display: block;
  font-size: 0.92rem;
  line-height: 1.4;
  color: var(--eds-sys-on-surface);
}

.course-toc-sidebar .toc-course-info span {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  margin-top: 4px;
  font-size: 0.72rem;
  line-height: 1.55;
  color: var(--eds-sys-on-surface-muted);
}

.course-toc-sidebar .nav-filter {
  margin: 6px 2px 10px;
}

.course-toc-sidebar .toc-nav-list {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  padding-right: 4px;
  scrollbar-width: thin;
  scrollbar-color: var(--eds-sys-outline) transparent;
  contain: layout style;
}

/* Parallel peer item: lighter companion highlight while sibling card is primary */
html .course-shell .course-toc-sidebar .chapter-nav button.nav-sublink.active-peer {
  background-color: color-mix(
    in srgb,
    var(--eds-sys-primary) 8%,
    var(--eds-sys-surface-elevated)
  ) !important;
  color: var(--eds-sys-on-surface-secondary) !important;
  font-weight: 550 !important;
}

html
  body
  .course-shell
  aside#course-sidebar
  .chapter-nav
  button.nav-sublink.active-peer.toc-progress-item {
  background-image: linear-gradient(
    to right,
    color-mix(in srgb, var(--eds-sys-primary) 16%, var(--eds-sys-surface-elevated)) 0%,
    color-mix(in srgb, var(--eds-sys-primary) 16%, var(--eds-sys-surface-elevated))
      var(--toc-progress, 0%),
    color-mix(in srgb, var(--eds-sys-primary) 7%, var(--eds-sys-surface-elevated))
      var(--toc-progress, 0%),
    color-mix(in srgb, var(--eds-sys-primary) 7%, var(--eds-sys-surface-elevated)) 100%
  ) !important;
  background-repeat: no-repeat !important;
}
</style>

<style>
.course-toc-sidebar .nav-sub-row {
  display: flex;
  align-items: center;
  gap: 2px;
}

.course-toc-sidebar .nav-sub-row .nav-sublink {
  flex: 1 1 auto;
  min-width: 0;
}

.course-toc-sidebar .nav-sub-toggle {
  flex: 0 0 24px;
  width: 24px;
  height: 26px;
  display: grid;
  place-items: center;
  border: 0;
  background: transparent;
  color: var(--eds-sys-on-surface-muted);
  cursor: pointer;
  border-radius: 4px;
}

.course-toc-sidebar .nav-sub-toggle svg {
  transition: transform 150ms ease;
}

.course-toc-sidebar .nav-sub-item.expanded > .nav-sub-row .nav-sub-toggle svg {
  transform: rotate(180deg);
}

.course-toc-sidebar .nav-leaf-children {
  margin-left: 14px;
  padding-left: 6px;
  border-left: 1px solid var(--eds-sys-outline-subtle);
}

html .course-shell .course-toc-sidebar .chapter-nav button.nav-leaf {
  display: flex;
  align-items: center;
  width: 100%;
  min-height: 26px;
  padding: 3px 8px 3px 10px;
  border: 0 !important;
  border-left: 0 !important;
  border-radius: var(--eds-comp-toc-item-radius);
  background: transparent;
  color: var(--eds-sys-on-surface-muted) !important;
  font-size: 0.73rem;
  font-weight: 500;
  line-height: 1.35;
  text-align: left;
  cursor: pointer;
}

html .course-shell .course-toc-sidebar .chapter-nav button.nav-leaf:hover {
  background-color: var(--eds-comp-toc-item-hover-bg) !important;
  color: var(--eds-sys-on-surface) !important;
}

html .course-shell .course-toc-sidebar .chapter-nav button.nav-leaf.active {
  background-color: color-mix(
    in srgb,
    var(--eds-sys-primary) 12%,
    var(--eds-sys-surface-elevated)
  ) !important;
  color: var(--eds-sys-on-surface) !important;
  font-weight: 650 !important;
}

.course-toc-sidebar .nav-leaf > span {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>

<style>
html .course-shell .course-toc-sidebar .chapter-nav button.nav-leaf.active-peer {
  background-color: color-mix(
    in srgb,
    var(--eds-sys-primary) 11%,
    var(--eds-sys-surface-elevated)
  ) !important;
  color: var(--eds-sys-on-surface) !important;
  font-weight: 600 !important;
}
</style>
