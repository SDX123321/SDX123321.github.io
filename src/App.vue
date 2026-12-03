<script setup lang="ts">
import { ref } from 'vue'
import { RouterView } from 'vue-router'
import { Moon, Sun } from 'lucide-vue-next'
import AmbientField from './components/experience/AmbientField.vue'
import BootIntro from './components/experience/BootIntro.vue'
import TurnstileGate from './components/TurnstileGate.vue'
import { useTheme } from './composables/useTheme'
import { useChromeMotion } from './composables/useChromeMotion'
import { announceIntroReady, shouldPlayBootIntro } from './composables/useBootIntro'
import { hasTurnstileVerification } from './features/security/verificationSession'

const { isDark, toggleTheme } = useTheme()
const verified = ref(hasTurnstileVerification())
const showIntro = ref(false)

useChromeMotion()

if (verified.value) {
  if (shouldPlayBootIntro()) showIntro.value = true
  else announceIntroReady()
}

function handleVerified() {
  verified.value = true
  if (shouldPlayBootIntro()) showIntro.value = true
  else announceIntroReady()
}

function finishIntro() {
  showIntro.value = false
}
</script>

<template>
  <AmbientField v-if="verified" />
  <BootIntro v-if="verified && showIntro" @complete="finishIntro" />
  <a v-if="verified" class="skip-link" href="#main-content">跳到主要内容</a>
  <RouterView v-if="verified" v-slot="{ Component, route }">
    <Transition name="route-shift" mode="out-in">
      <component :is="Component" :key="route.matched[0]?.path ?? route.path" />
    </Transition>
  </RouterView>
  <TurnstileGate v-else @verified="handleVerified" />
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
