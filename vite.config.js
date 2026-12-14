import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// base relativa: el build funciona servido desde cualquier subdirectorio (GitLab Pages, etc.)
export default defineConfig({
  plugins: [react()],
  base: './',
})
