import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // BACKEND_URL in frontend/.env points the dev proxy at a backend on another port (default 8080).
  const backend = loadEnv(mode, process.cwd(), '').BACKEND_URL || 'http://localhost:8080'
  return {
    plugins: [react()],
    // In `npm run dev`, forward /api to the backend like nginx does in Docker
    server: { proxy: { '/api': backend } },
  }
})
