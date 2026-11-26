import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // In `npm run dev`, forward /api to the backend like nginx does in Docker
  // /api/drill goes to qwen-app (Qwen2.5 proxy); it must come before the general /api rule.
  server: { proxy: { '/api/drill': 'http://localhost:3100', '/api': 'http://localhost:8080' } },
})
