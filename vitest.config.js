import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  test: {
    environment: 'jsdom',
    css: true,
    include: ['tests/**/*.spec.{js,ts}'],
    restoreMocks: true,
  },
})
