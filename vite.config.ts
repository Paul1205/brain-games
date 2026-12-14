import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { serviceWorker } from './vite-plugin-sw.ts'

// base './' makes the build work from any sub-path (e.g. GitHub Pages)
export default defineConfig({
  base: './',
  plugins: [react(), serviceWorker()],
})
