// Same-origin by default: nginx (Docker) and the Vite dev proxy forward /api to the backend.
// Set VITE_API_URL in frontend/.env to call a backend on another address.
const API_URL = import.meta.env.VITE_API_URL ?? ''

async function request(path, options) {
  const response = await fetch(`${API_URL}${path}`, options)
  if (!response.ok) {
    throw new Error(`Request to ${path} failed with status ${response.status}`)
  }
  return response.json()
}

export const getHello = () => request('/api/hello')
