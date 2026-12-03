<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Cloud, LoaderCircle, RefreshCw, ShieldCheck } from 'lucide-vue-next'
import { useTheme } from '../composables/useTheme'
import { verifyTurnstileToken } from '../features/security/verifyToken'
import { markTurnstileVerified } from '../features/security/verificationSession'

type GateState = 'loading' | 'ready' | 'verifying' | 'error'

interface TurnstileConfig {
  sitekey?: string
}

const emit = defineEmits<{ verified: [] }>()
const widgetElement = ref<HTMLElement | null>(null)
const state = ref<GateState>('loading')
const errorMessage = ref('')
const { isDark } = useTheme()
let widgetId: string | null = null
let siteKey = ''
let disposed = false
let scriptPromise: Promise<void> | null = null

const statusText = computed(() => {
  if (state.value === 'verifying') return '正在确认验证结果…'
  if (state.value === 'ready') return '请完成下方的人机验证，验证通过后自动进入网站。'
  if (state.value === 'error') return errorMessage.value || '验证服务暂时不可用，请稍后重试。'
  return '正在连接 Cloudflare 验证服务…'
})

function loadTurnstileScript() {
  if (window.turnstile) return Promise.resolve()
  if (scriptPromise) return scriptPromise

  scriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-turnstile-api]')
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true })
      existing.addEventListener('error', () => reject(new Error('turnstile_script_failed')), {
        once: true,
      })
      return
    }

    const script = document.createElement('script')
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    script.async = true
    script.defer = true
    script.dataset.turnstileApi = 'true'
    script.addEventListener('load', () => resolve(), { once: true })
    script.addEventListener('error', () => reject(new Error('turnstile_script_failed')), {
      once: true,
    })
    document.head.appendChild(script)
  }).catch((error) => {
    scriptPromise = null
    throw error
  })

  return scriptPromise
}

async function resolveSiteKey() {
  const configured = import.meta.env.VITE_TURNSTILE_SITE_KEY?.trim()
  if (configured) return configured

  const response = await fetch('/api/turnstile-verify/config', {
    cache: 'no-store',
    headers: { Accept: 'application/json' },
  })
  if (!response.ok) throw new Error('turnstile_config_failed')
  const config = (await response.json()) as TurnstileConfig
  if (!config.sitekey) throw new Error('turnstile_config_failed')
  return config.sitekey
}

function removeWidget() {
  if (!widgetId) return
  try {
    window.turnstile?.remove(widgetId)
  } catch {
    // The widget may already have been removed by a reload.
  }
  widgetId = null
}

function renderWidget() {
  if (!widgetElement.value || !window.turnstile || !siteKey) return
  removeWidget()
  state.value = 'ready'
  widgetId = window.turnstile.render(widgetElement.value, {
    sitekey: siteKey,
    action: 'site-entry',
    theme: isDark.value ? 'dark' : 'light',
    appearance: 'always',
    size: 'normal',
    callback: (token: string) => void handleToken(token),
    'timeout-callback': () => {
      state.value = 'error'
      errorMessage.value = '验证超时，请重新验证。'
    },
    'error-callback': () => {
      state.value = 'error'
      errorMessage.value = 'Cloudflare 验证组件加载失败，请检查网络后重试。'
    },
    'unsupported-callback': () => {
      state.value = 'error'
      errorMessage.value = '当前浏览器不支持人机验证，请更换浏览器。'
    },
  })
}

async function handleToken(token: string) {
  state.value = 'verifying'
  const result = await verifyTurnstileToken(token)
  if (disposed) return

  if (!result.success) {
    state.value = 'error'
    errorMessage.value =
      result.error === 'timeout-or-duplicate'
        ? '验证码已失效，请重新验证。'
        : '验证未通过，请重新完成人机验证。'
    removeWidget()
    return
  }

  markTurnstileVerified()
  emit('verified')
}

async function initialize() {
  state.value = 'loading'
  errorMessage.value = ''
  try {
    const [key] = await Promise.all([resolveSiteKey(), loadTurnstileScript()])
    if (disposed || !widgetElement.value) return
    siteKey = key
    renderWidget()
  } catch {
    if (disposed) return
    state.value = 'error'
    errorMessage.value = '无法连接 Cloudflare 验证服务，请检查网络后重试。'
  }
}

onMounted(() => {
  if (import.meta.env.DEV && import.meta.env.VITE_TURNSTILE_FORCE !== '1') {
    emit('verified')
    return
  }
  void initialize()
})

onBeforeUnmount(() => {
  disposed = true
  removeWidget()
})

watch(isDark, () => {
  if (state.value === 'ready') renderWidget()
})
</script>

<template>
  <div class="turnstile-gate" role="dialog" aria-modal="true" aria-labelledby="turnstile-title">
    <div class="gate-ambient" aria-hidden="true">
      <span></span>
      <span></span>
    </div>

    <section class="gate-card">
      <header class="gate-brand">
        <span class="gate-brand-mark"><ShieldCheck :size="20" aria-hidden="true" /></span>
        <span>
          <small>安全学习空间</small>
          <strong>期末复习笔记</strong>
        </span>
        <span class="gate-cloud-mark"><Cloud :size="18" aria-hidden="true" /> Cloudflare</span>
      </header>

      <div class="gate-copy">
        <p class="gate-kicker">访问验证</p>
        <h1 id="turnstile-title">先确认你是真实访客</h1>
        <p class="gate-lead">
          网站启用了 Cloudflare Turnstile 人机验证。完成一次验证后，本浏览器会话在 12
          小时内无需重复验证。
        </p>
      </div>

      <div class="gate-widget-shell" :aria-busy="state === 'loading' || state === 'verifying'">
        <div ref="widgetElement" class="gate-widget" aria-label="Cloudflare 人机验证"></div>

        <div v-if="state === 'loading' || state === 'verifying'" class="gate-progress">
          <LoaderCircle :size="18" aria-hidden="true" />
          <span>{{ state === 'loading' ? '正在准备验证组件…' : '正在核对验证结果…' }}</span>
        </div>
      </div>

      <p class="gate-status" :class="`is-${state}`" role="status" aria-live="polite">
        {{ statusText }}
      </p>

      <button v-if="state === 'error'" class="gate-retry" type="button" @click="initialize">
        <RefreshCw :size="16" aria-hidden="true" />
        重新验证
      </button>

      <footer class="gate-foot">
        <ShieldCheck :size="15" aria-hidden="true" />
        验证由 Cloudflare 提供，仅用于区分自动流量，不会读取答题记录。
      </footer>
    </section>
  </div>
</template>

<style scoped>
.turnstile-gate {
  position: fixed;
  z-index: 400;
  inset: 0;
  overflow: auto;
  padding: clamp(24px, 6vw, 76px) 20px;
  display: grid;
  place-items: center;
  background:
    radial-gradient(
      circle at 18% 12%,
      color-mix(in srgb, var(--paper-1) 78%, transparent),
      transparent 28rem
    ),
    repeating-linear-gradient(
      0deg,
      transparent 0 31px,
      color-mix(in srgb, var(--ink) 2.8%, transparent) 31px 32px
    ),
    var(--paper-0);
}

.gate-ambient {
  position: fixed;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}

.gate-ambient::before {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(color-mix(in srgb, var(--rule) 44%, transparent) 1px, transparent 1px),
    linear-gradient(90deg, color-mix(in srgb, var(--rule) 44%, transparent) 1px, transparent 1px);
  background-size: 38px 38px;
  mask-image: radial-gradient(circle at center, black, transparent 72%);
  content: '';
  opacity: 0.36;
}

.gate-ambient span {
  position: absolute;
  width: 210px;
  height: 210px;
  border: 1px solid color-mix(in srgb, var(--seal) 16%, transparent);
  border-radius: 50%;
}

.gate-ambient span:first-child {
  top: -90px;
  right: 12%;
}

.gate-ambient span:last-child {
  bottom: -130px;
  left: 8%;
  width: 320px;
  height: 320px;
}

.gate-card {
  position: relative;
  z-index: 1;
  width: min(620px, 100%);
  overflow: hidden;
  border: 1px solid var(--rule-strong);
  border-radius: 4px;
  background: linear-gradient(
    145deg,
    color-mix(in srgb, var(--paper-1) 98%, transparent),
    var(--paper-2)
  );
  box-shadow:
    8px 9px 0 color-mix(in srgb, var(--paper-shadow) 78%, transparent),
    inset 0 1px 0 color-mix(in srgb, white 22%, transparent);
}

.gate-card::before {
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  height: 4px;
  background: var(--seal);
  content: '';
}

.gate-brand {
  min-height: 78px;
  padding: 17px 22px;
  display: flex;
  align-items: center;
  gap: 12px;
  border-bottom: 1px solid var(--rule);
  background: color-mix(in srgb, var(--paper-2) 76%, transparent);
}

.gate-brand-mark {
  width: 42px;
  height: 42px;
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  border: 1px solid color-mix(in srgb, var(--seal) 30%, var(--rule));
  border-radius: 2px;
  background: var(--seal-soft);
  color: var(--seal);
}

.gate-brand small,
.gate-brand strong {
  display: block;
}

.gate-brand small {
  margin-bottom: 3px;
  color: var(--seal);
  font-size: 0.62rem;
  font-weight: 800;
  letter-spacing: 0.13em;
}

.gate-brand strong {
  font-family: var(--font-display);
  font-size: 0.92rem;
}

.gate-cloud-mark {
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--ink-faint);
  font-size: 0.68rem;
  font-weight: 700;
}

.gate-copy {
  padding: 38px 42px 22px;
}

.gate-kicker {
  margin: 0 0 10px;
  color: var(--seal);
  font-size: 0.68rem;
  font-weight: 850;
  letter-spacing: 0.15em;
  text-transform: uppercase;
}

.gate-copy h1 {
  margin: 0;
  color: var(--ink);
  font-family: var(--font-display);
  font-size: clamp(1.9rem, 5vw, 2.8rem);
  line-height: 1.12;
  letter-spacing: -0.02em;
}

.gate-lead {
  max-width: 50ch;
  margin: 17px 0 0;
  color: var(--ink-soft);
  font-size: 0.9rem;
  line-height: 1.8;
}

.gate-widget-shell {
  min-height: 104px;
  margin: 0 42px;
  padding: 18px;
  display: grid;
  place-items: center;
  border: 1px solid var(--rule);
  border-radius: 2px;
  background: linear-gradient(
    180deg,
    color-mix(in srgb, var(--paper-2) 92%, transparent),
    var(--paper-1)
  );
}

.gate-widget {
  width: min(100%, 360px);
  min-height: 65px;
  display: grid;
  place-items: center;
}

.gate-widget :deep(iframe) {
  max-width: 100%;
}

.gate-progress {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--ink-faint);
  font-size: 0.76rem;
}

.gate-progress svg {
  animation: gate-spin 900ms linear infinite;
}

.gate-status {
  min-height: 44px;
  margin: 16px 42px 0;
  color: var(--ink-faint);
  font-size: 0.76rem;
  line-height: 1.65;
}

.gate-status.is-error {
  color: var(--danger);
}

.gate-status.is-verifying {
  color: var(--seal);
}

.gate-retry {
  min-height: 40px;
  margin: 0 42px 6px;
  padding: 0 14px;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  border: 1px solid color-mix(in srgb, var(--seal) 36%, var(--rule));
  border-radius: 2px;
  background: var(--seal-soft);
  color: var(--seal);
  font-size: 0.78rem;
  font-weight: 750;
}

.gate-retry:hover {
  border-color: var(--seal);
}

.gate-foot {
  margin-top: 22px;
  padding: 17px 42px 20px;
  display: flex;
  align-items: flex-start;
  gap: 7px;
  border-top: 1px solid var(--rule);
  color: var(--ink-faint);
  font-size: 0.68rem;
  line-height: 1.65;
}

.gate-foot svg {
  flex: 0 0 auto;
  margin-top: 2px;
  color: var(--sage);
}

@keyframes gate-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 560px) {
  .turnstile-gate {
    padding: 16px 12px 92px;
  }

  .gate-card {
    border-radius: 3px;
    box-shadow: 4px 5px 0 color-mix(in srgb, var(--paper-shadow) 68%, transparent);
  }

  .gate-brand {
    padding: 14px 16px;
  }

  .gate-cloud-mark {
    font-size: 0;
  }

  .gate-cloud-mark svg {
    width: 20px;
    height: 20px;
  }

  .gate-copy {
    padding: 30px 22px 18px;
  }

  .gate-widget-shell {
    margin: 0 16px;
    padding: 14px 10px;
  }

  .gate-status {
    margin-right: 22px;
    margin-left: 22px;
  }

  .gate-retry {
    margin-left: 22px;
  }

  .gate-foot {
    padding: 15px 22px 18px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .gate-progress svg {
    animation: none;
  }
}
</style>
