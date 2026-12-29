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
  activeLeafId?: string
  expandedLeaves?: Record<string, boolean>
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
    children.value.some(
      (c) =>
        c.id === props.activeHeading ||
        c.id === props.activeLeafId ||
        Boolean(c.children?.some((leaf) => leaf.id === props.activeLeafId)),
    ),
)

function isLeafGroupOpen(childId: string) {
  return Boolean(props.forceOpen || props.expandedLeaves?.[childId])
}

function isLeafActiveUnder(child: NavLink) {
  return Boolean(
    props.activeLeafId && child.children?.some((leaf) => leaf.id === props.activeLeafId),
  )
}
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
      <template v-for="child in children" :key="child.id">
        <div
          class="nav-sub-item"
          :class="{ 'has-leaves': child.children?.length, expanded: isLeafGroupOpen(child.id) }"
        >
          <div class="nav-sub-row">
            <CourseTocLink
              :id="child.id"
              :label="child.label"
              variant="sub"
              :active="activeHeading === child.id"
              :peer="peerHeadingIds?.includes(child.id)"
              :current="activeHeading === child.id || activeLeafId === child.id"
              :has-active-child="isLeafActiveUnder(child)"
              @navigate="emit('navigate', $event)"
            />
            <button
              v-if="child.children?.length"
              type="button"
              class="nav-sub-toggle"
              :aria-expanded="isLeafGroupOpen(child.id)"
              :aria-label="`展开或收起 ${child.label} 的子目录`"
              @click="emit('toggleGroup', child.id)"
            >
              <ChevronDown :size="12" />
            </button>
          </div>
          <div
            v-if="child.children?.length"
            v-show="isLeafGroupOpen(child.id)"
            class="nav-leaf-children"
          >
            <CourseTocLink
              v-for="leaf in child.children"
              :id="leaf.id"
              :key="leaf.id"
              :label="leaf.label"
              variant="leaf"
              :active="activeLeafId === leaf.id"
              :peer="peerHeadingIds?.includes(leaf.id)"
              :current="activeLeafId === leaf.id"
              @navigate="emit('navigate', $event)"
            />
          </div>
        </div>
      </template>
    </div>
  </div>
</template>
