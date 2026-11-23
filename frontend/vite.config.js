import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // In `npm run dev`, forward /api to the backend like nginx does in Docker
  server: { proxy: { '/api': 'http://localhost:8080' } },
})
