import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  workers: 1,
  use: { channel: process.env.PW_CHANNEL || undefined, locale: 'en-US', reducedMotion: 'reduce' }
})
