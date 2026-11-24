// Same-origin by default: nginx (Docker) and the Vite dev proxy forward /api to the backend.
// Set VITE_API_URL in frontend/.env to call a backend on another address.
const API_URL = import.meta.env.VITE_API_URL ?? ''

async function request(path, options) {
  const response = await fetch(`${API_URL}${path}`, options)
  if (!response.ok) {
    // The backend answers errors as { "error": "..." }.
    const body = await response.json().catch(() => null)
    throw new Error(body?.error ?? `Request to ${path} failed with status ${response.status}`)
  }
  return response.json()
}

export const getHello = () => request('/api/hello')

// Sends the visible conversation ([] to start) and returns
// { reply, questionNumber, totalQuestions, finished }. The assessment prompt is added by the backend.
export const nextInterviewMessage = (messages) =>
  request('/api/interview', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages }),
  })
