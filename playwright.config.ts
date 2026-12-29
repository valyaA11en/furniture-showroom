import { defineConfig } from '@playwright/test'

export default defineConfig({
  testMatch: '**/wardrobe.spec.ts',
  use: { baseURL: 'http://127.0.0.1:4181' },
  webServer: {
    command: 'node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 4181 --strictPort --bypass-lock',
    url: 'http://127.0.0.1:4181',
  },
})
