<script setup lang="ts">
import { computed } from 'vue'
import { ChevronDown, ChevronRight, ListTree, Search, X } from 'lucide-vue-next'
import type { NavLink } from '../../types/course'
import type { Course } from '../../types/course'

const props = defineProps<{
  course: Course
  open: boolean
  isDesktop: boolean
  activeSection: string
  activeHeading: string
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

const cleanLabel = (label: string) =>
  label
    .replace(/<span\b[^>]*\bclass=["'][^"']*\bicon\b[^"']*["'][^>]*>.*?<\/span>/gis, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([\da-f]+);/gi, (_, code: string) =>
      String.fromCodePoint(Number.parseInt(code, 16)),
    )
    .replace(/\s+/g, ' ')
    .trim()

const filteredNav = computed(() => {
  const q = props.navQuery.trim().toLowerCase()
  const nav = props.course.nav ?? []
  if (!q) return nav
  return nav.filter((link) => {
    const children = (link.children ?? []).map((c) => c.label).join(' ')
    return (link.label + ' ' + (link.keywords ?? '') + ' ' + children).toLowerCase().includes(q)
  })
})

function isGroupOpen(link: NavLink) {
  if (props.navQuery.trim()) return true
  return Boolean(props.expandedNav[link.id])
}

function isParentActive(link: NavLink) {
  return props.activeSection === link.id
}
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
      <button
        v-if="!isDesktop"
        type="button"
        class="toc-close"
        aria-label="收起目录"
        @click="emit('close')"
      >
        <X :size="17" />
      </button>
    </div>
    <RouterLink class="course-back" to="/">返回全部课程</RouterLink>
    <div class="toc-course-info">
      <strong>{{ course.name }}</strong>
      <span>{{ course.description }}</span>
    </div>
    <div class="sidebar-tools">
      <button type="button" @click="emit('openSearch')">
        <Search :size="15" />页内搜索<kbd>Ctrl F</kbd>
      </button>
    </div>
    <div v-if="course.nav.length > 12" class="nav-filter">
      <ListTree :size="14" aria-hidden="true" />
      <input
        :value="navQuery"
        type="search"
        placeholder="筛选章节…"
        aria-label="筛选目录"
        @input="emit('update:navQuery', ($event.target as HTMLInputElement).value)"
      />
    </div>
    <nav class="chapter-nav toc-nav-list" aria-label="章节目录">
      <div
        v-for="link in filteredNav"
        :key="link.id"
        class="nav-item"
        :class="{ 'has-children': link.children?.length, expanded: isGroupOpen(link) }"
      >
        <div class="nav-row">
          <button
            type="button"
            class="nav-link"
            :class="{ active: isParentActive(link) }"
            :aria-current="activeHeading === link.id ? 'location' : undefined"
            @click="emit('navigate', link.id)"
          >
            <span>{{ cleanLabel(link.label) }}</span>
          </button>
          <button
            v-if="link.children?.length"
            type="button"
            class="nav-toggle"
            :aria-expanded="isGroupOpen(link)"
            :aria-label="`展开或收起 ${cleanLabel(link.label)}`"
            @click="emit('toggleGroup', link.id)"
          >
            <ChevronDown :size="15" />
          </button>
          <ChevronRight v-else class="nav-leaf-icon" :size="14" aria-hidden="true" />
        </div>
        <div v-if="link.children?.length" class="nav-children">
          <button
            v-for="child in link.children"
            :key="child.id"
            type="button"
            class="nav-sublink"
            :class="{ active: activeHeading === child.id }"
            :aria-current="activeHeading === child.id ? 'location' : undefined"
            @click="emit('navigate', child.id)"
          >
            {{ cleanLabel(child.label) }}
          </button>
        </div>
      </div>
    </nav>
    <slot name="footer" />
  </aside>
</template>

<style>
/* Shared TOC visual rules: background color indicates current item, zero left brackets */
.course-toc-sidebar .nav-link,
.course-toc-sidebar .nav-sublink {
  border: 0 !important;
  box-shadow: none !important;
  background-color: transparent !important;
}

.course-toc-sidebar .nav-link.active {
  background-color: color-mix(in srgb, var(--course-accent) 16%, var(--color-paper-2)) !important;
  color: var(--color-ink) !important;
  font-weight: 700 !important;
  border-radius: 8px !important;
}

.course-toc-sidebar .nav-sublink.active {
  background-color: color-mix(in srgb, var(--course-accent) 16%, var(--color-paper-2)) !important;
  color: var(--color-ink) !important;
  font-weight: 700 !important;
  border-radius: 7px !important;
}

.course-toc-sidebar .nav-link.has-active-child {
  font-weight: 600;
}

.course-toc-sidebar .toc-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 4px 8px 12px;
  border-bottom: 1px solid var(--color-rule);
  margin-bottom: 12px;
}

.course-toc-sidebar .toc-header-label {
  font-size: 0.8rem;
  font-weight: 700;
  color: var(--color-muted);
}

.course-toc-sidebar .toc-close {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--color-muted);
  cursor: pointer;
}

.course-toc-sidebar .toc-course-info {
  padding: 10px 8px 6px;
}

.course-toc-sidebar .toc-course-info strong {
  display: block;
  font-size: 0.95rem;
  line-height: 1.4;
  color: var(--color-ink);
}

.course-toc-sidebar .toc-course-info span {
  display: block;
  margin-top: 5px;
  font-size: 0.74rem;
  line-height: 1.65;
  color: var(--color-muted);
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
  scrollbar-color: var(--color-rule) transparent;
}
</style>
