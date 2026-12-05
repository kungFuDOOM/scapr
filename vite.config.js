import { defineConfig } from 'vite'

export default defineConfig({
  base: '/scapr/',
  build: {
    chunkSizeWarningLimit: 800,
  },
})
