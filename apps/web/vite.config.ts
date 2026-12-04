import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

const api = process.env.VITE_API_PROXY ?? 'http://localhost:3333'
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  // allowedHosts: túneis do ngrok, para o webhook do Asaas chegar ao ambiente local.
  server: { port: 5180, strictPort: true, allowedHosts: ['.ngrok-free.app', '.ngrok-free.dev', '.ngrok.app'], proxy: { '/api': api, '/media': api } },
  // Fontes embutidas como data: URI atrapalham o cache e a CSP.
  build: { assetsInlineLimit: 0, sourcemap: false },
})
