import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Netlify (production) serves from the domain root. GitHub Pages needs the
  // '/personal_website/' prefix instead — only applied when explicitly building
  // for that target (npm run build:ghpages), so the default `npm run build`
  // used by Netlify emits correct root-relative asset paths.
  base: process.env.GH_PAGES ? '/personal_website/' : '/',
  server: {
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        templates: resolve(__dirname, 'templates/index.html'),
        templatesLawFirm: resolve(__dirname, 'templates/law-firm/index.html'),
        templatesDental: resolve(__dirname, 'templates/dental/index.html'),
        templatesRealEstate: resolve(__dirname, 'templates/real-estate/index.html'),
      },
    },
  },
})