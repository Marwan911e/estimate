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

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
