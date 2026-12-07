import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/tokens.css'
import './styles/app.css'
import './styles/shared.css'
import './styles/drill.css'
import './styles/result.css'
import './styles/skill-card.css'
import './styles/reports.css'
import './styles/landing.css'
import App from './App.jsx'

const start = () =>
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )

// The public demo has no backend: `npm run build:demo` answers /api in the browser (see demo/demoApi.js).
if (import.meta.env.MODE === 'demo') {
  import('./demo/demoApi.js').then(({ installDemo }) => {
    installDemo()
    start()
  })
} else {
  start()
}
