<script setup lang="ts">
import { computed } from 'vue'
import { ChevronDown } from 'lucide-vue-next'
import type { NavLink } from '../../types/course'
import { formatNavLabel } from '../../lib/courseNavBuilder'
import CourseTocLink from './CourseTocLink.vue'

const props = defineProps<{
  link: NavLink
  expanded: boolean
  activeSection: string
  activeHeading: string
  peerHeadingIds?: string[]
  forceOpen?: boolean
}>()

const emit = defineEmits<{
  (e: 'navigate', id: string): void
  (e: 'toggleGroup', id: string): void
}>()

const children = computed(() => props.link.children ?? [])
const hasChildren = computed(() => children.value.length > 0)
const isOpen = computed(() => props.forceOpen || props.expanded)
const label = computed(() => formatNavLabel(props.link.label))
const childActive = computed(
  () =>
    props.activeSection === props.link.id ||
    children.value.some((c) => c.id === props.activeHeading),
)
</script>

<template>
  <div class="nav-item" :class="{ 'has-children': hasChildren, expanded: isOpen }">
    <div class="nav-row">
      <CourseTocLink
        :id="link.id"
        :label="link.label"
        variant="top"
        :active="activeSection === link.id"
        :current="activeHeading === link.id"
        :has-active-child="childActive"
        @navigate="emit('navigate', $event)"
      />
      <button
        v-if="hasChildren"
        type="button"
        class="nav-toggle"
        :aria-expanded="isOpen"
        :aria-label="`展开或收起 ${label}`"
        @click="emit('toggleGroup', link.id)"
      >
        <ChevronDown :size="15" />
      </button>
    </div>
    <div v-if="hasChildren" v-show="isOpen" class="nav-children">
      <CourseTocLink
        v-for="child in children"
        :id="child.id"
        :key="child.id"
        :label="child.label"
        variant="sub"
        :active="activeHeading === child.id"
        :peer="peerHeadingIds?.includes(child.id)"
        :current="activeHeading === child.id"
        @navigate="emit('navigate', $event)"
      />
    </div>
  </div>
</template>
