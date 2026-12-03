<script setup lang="ts">
import { ref } from 'vue'
import { RouterView } from 'vue-router'
import { Moon, Sun } from 'lucide-vue-next'
import TurnstileGate from './components/TurnstileGate.vue'
import { useTheme } from './composables/useTheme'
import { hasTurnstileVerification } from './features/security/verificationSession'

const { isDark, toggleTheme } = useTheme()
const verified = ref(hasTurnstileVerification())
</script>

<template>
  <a v-if="verified" class="skip-link" href="#main-content">跳到主要内容</a>
  <RouterView v-if="verified" />
  <TurnstileGate v-else @verified="verified = true" />
  <button
    class="theme-switch"
    type="button"
    :aria-label="isDark ? '切换到浅色模式' : '切换到深色模式'"
    :title="isDark ? '切换到浅色模式' : '切换到深色模式'"
    @click="toggleTheme"
  >
    <Sun v-if="isDark" :size="18" aria-hidden="true" />
    <Moon v-else :size="18" aria-hidden="true" />
  </button>
</template>
