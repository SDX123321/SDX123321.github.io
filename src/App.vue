<script setup lang="ts">
import { ref, watch } from 'vue'
import { RouterView } from 'vue-router'
import { Moon, Sun } from 'lucide-vue-next'
import AmbientField from './components/experience/AmbientField.vue'
import BootIntro from './components/experience/BootIntro.vue'
import TurnstileGate from './components/TurnstileGate.vue'
import LoadingIndicator from './components/LoadingIndicator.vue'
import AccountWidget from './features/account/AccountWidget.vue'
import { useTheme } from './composables/useTheme'
import { useChromeMotion } from './composables/useChromeMotion'
import { announceIntroReady, shouldPlayBootIntro } from './composables/useBootIntro'
import { hasTurnstileVerification } from './features/security/verificationSession'
import { pendingPage } from './router'

const { isDark, toggleTheme } = useTheme()
const verified = ref(hasTurnstileVerification())
const showIntro = ref(false)
const showLoading = ref(false)

useChromeMotion()

watch(
  pendingPage,
  (pending, _, onCleanup) => {
    showLoading.value = false
    if (!pending) return
    const delay = setTimeout(() => {
      showLoading.value = true
    }, 120)
    onCleanup(() => clearTimeout(delay))
  },
  { immediate: true },
)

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
  <LoadingIndicator
    v-if="verified && showLoading && !showIntro"
    class="site-loading--route"
    label="正在加载页面"
  />
  <a v-if="verified" class="skip-link" href="#main-content">跳到主要内容</a>
  <RouterView v-if="verified" v-slot="{ Component, route }">
    <Transition name="route-shift" mode="out-in">
      <component :is="Component" :key="route.matched[0]?.path ?? route.path" />
    </Transition>
  </RouterView>
  <TurnstileGate v-else @verified="handleVerified" />
  <AccountWidget v-if="verified" />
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
