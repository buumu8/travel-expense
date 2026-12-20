import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// base './' + HashRouter = works on GitHub Pages under any repo path
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
})
