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

// The topics that can be assessed: [{ area, topics: [{ name, featured, aliases }] }].
export const getInterviewTopics = () => request('/api/interview/topics')

// What the frontend sends as the answer when the candidate presses Skip (same as the backend).
export const SKIPPED_ANSWER = '(skipped)'

// Sends the chosen setup ({ topics, questionCount }) and the visible conversation ([] to start).
// Returns { reply, questionNumber, totalQuestions, finished }. The backend adds the hidden prompt.
export const nextInterviewMessage = ({ topics, questionCount }, messages) =>
  request('/api/interview', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ topics, questionCount, messages }),
  })

// Drill endpoints are served by qwen-app (the Qwen2.5 proxy that holds the hidden prompts).
const post = (path, body) =>
  request(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })

export const nextDrillQuestion = (goal, history) => post('/api/drill/next', { goal, history })
export const gradeDrill = (goal, history) => post('/api/drill/grade', { goal, history })
