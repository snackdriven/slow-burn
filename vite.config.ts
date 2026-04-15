import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base: '/ecm/' so assets resolve when deployed to tooling.snackdriven.com/ecm
export default defineConfig({
  plugins: [react()],
  base: '/ecm/',
})
