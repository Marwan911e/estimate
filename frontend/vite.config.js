import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // In `npm run dev`, forward /api to the backend like nginx does in Docker
  // /api/drill goes to qwen-app (Qwen2.5 proxy); it must come before the general /api rule.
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
  server: { proxy: { '/api/drill': 'http://localhost:3100', '/api': 'http://localhost:8080' } },
})
