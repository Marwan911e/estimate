// Base URL of the Spring Boot backend. Override with VITE_API_URL in frontend/.env.
const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8080'

async function request(path, options) {
  const response = await fetch(`${API_URL}${path}`, options)
  if (!response.ok) {
    throw new Error(`Request to ${path} failed with status ${response.status}`)
  }
  return response.json()
}

export const getHello = () => request('/api/hello')
