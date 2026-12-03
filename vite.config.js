import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    // React + Framer Motion land around 200 kB gzipped; that is the floor for
    // this stack, not a sign of stray imports.
    chunkSizeWarningLimit: 800,
  },
})
