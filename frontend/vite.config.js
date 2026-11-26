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
    // Quality gate (docs/process/QUALITY_GATE.md): `npm run test:coverage` fails below these minimums. Only the code
    // that has unit tests is measured (the API client and shared helpers); the pages are not unit tested yet, so
    // counting them would only make the number meaningless. Add a file here when it gets tests.
    test: {
      coverage: {
        provider: 'v8',
        include: ['src/api/**', 'src/username.js'],
        exclude: ['**/*.test.js'],
        reporter: ['text', 'text-summary', 'cobertura'],
        thresholds: { lines: 90, statements: 70, branches: 70 },
      },
    },
  }
})
