import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base: '/slow-burn/' so assets resolve when deployed to tooling.snackdriven.com/slow-burn
export default defineConfig({
  plugins: [react()],
  base: '/slow-burn/',
})
