// Same-origin by default: nginx (Docker) and the Vite dev proxy forward /api to the backend.
// Set VITE_API_URL in frontend/.env to call a backend on another address.
const API_URL = import.meta.env.VITE_API_URL ?? ''

// CSRF (TDR-003): Spring puts the token in the XSRF-TOKEN cookie; we send it back in a header
// on every state-changing request. The login itself is an HttpOnly session cookie.
function csrfToken() {
  const match = document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]*)/)
  return match ? decodeURIComponent(match[1]) : null
}

// Sent on window when a request other than the login ones answers 401: the session expired (8 hours), so the
// app shows the login again instead of a broken page.
export const AUTH_EXPIRED_EVENT = 'estimate:auth-expired'
const NO_EXPIRY_CHECK = ['/api/auth/login', '/api/auth/register', '/api/auth/me']

// What the user reads when the backend sends no message (a proxy page, an empty body).
function friendlyMessage(status) {
  if (status === 401) return 'Your session has expired. Please log in again.'
  if (status === 413) return 'That is too large to send.'
  if (status === 429) return 'Too many requests. Please wait a moment and try again.'
  if (status >= 500) return 'Something went wrong on our side. Please try again in a moment.'
  return 'That did not work. Please try again.'
}

// How long a request may take before the app gives up on it. Without a limit a stalled server would leave the
// page spinning forever. A request that makes the backend call the AI model gets longer. The order matters:
// the backend stops waiting for the model after 120 s (RequestBudget), the browser after 125 s, nginx after 130 s
// (nginx.conf), so the user normally reads the backend's own message and not a gateway error.
export const DEFAULT_TIMEOUT_MS = 30_000
export const MODEL_TIMEOUT_MS = 125_000

const networkError = () => {
  // No answer at all: offline, the server is down, or the connection dropped. error.network lets callers retry.
  const error = new Error('Cannot reach the server. Check your connection and try again.')
  error.network = true
  return error
}

const timeoutError = () => {
  // error.timeout lets callers check whether what they sent went through anyway (see the Drill page).
  const error = new Error('The server took too long to answer. If you just sent something, reload the page: it may have gone through.')
  error.timeout = true
  return error
}

async function request(path, options = {}) {
  const { timeoutMs = DEFAULT_TIMEOUT_MS, ...init } = options
  const method = init.method ?? 'GET'
  // One timer covers everything: the CSRF call, the request and reading the answer.
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  const failure = () => (controller.signal.aborted ? timeoutError() : networkError())
  try {
    // A FormData body (the CV upload) sets its own multipart Content-Type.
    const headers = { ...(init.body && !(init.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}) }
    if (method !== 'GET') {
      if (!csrfToken()) {
        await fetch(`${API_URL}/api/auth/csrf`, { credentials: 'same-origin', signal: controller.signal }).catch(() => {
          throw failure()
        })
      }
      headers['X-XSRF-TOKEN'] = csrfToken()
    }
    let response
    try {
      response = await fetch(`${API_URL}${path}`, { credentials: 'same-origin', ...init, method, headers, signal: controller.signal })
    } catch {
      throw failure()
    }
    if (!response.ok) {
      // The backend answers errors as { "error": "..." }.
      const body = await response.json().catch(() => null)
      const error = new Error(body?.error ?? friendlyMessage(response.status))
      error.status = response.status
      if (response.status === 401 && !NO_EXPIRY_CHECK.includes(path) && typeof window !== 'undefined') {
        window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT))
      }
      throw error
    }
    if (response.status === 204) return null
    try {
      return await response.json()
    } catch (e) {
      if (controller.signal.aborted) throw timeoutError()
      throw e
    }
  } finally {
    clearTimeout(timer)
  }
}

const send = (method, path, body, options = {}) =>
  request(path, { method, body: body === undefined ? undefined : JSON.stringify(body), ...options })

// Requests that make the backend call the AI model.
const MODEL_CALL = { timeoutMs: MODEL_TIMEOUT_MS }

export const getHello = () => request('/api/hello')

// Accounts (TDR-003). Each returns { id, username, github, goal: { role, level } | null }.
export const me = () => request('/api/auth/me') // throws with status 401 when logged out
export const register = ({ username, password, github }) => send('POST', '/api/auth/register', { username, password, github })
export const login = ({ username, password }) => send('POST', '/api/auth/login', { username, password })
export const logout = () => send('POST', '/api/auth/logout')
// Deletes the account and all its data (Drills, answers, results); needs the password. 204, the session ends.
export const deleteAccount = (password) => send('POST', '/api/account/delete', { password })
export const setGoal = ({ role, level }) => send('PUT', '/api/account/goal', { role, level })

// The technologies that can be drilled: [{ area, topics: [{ name, featured, aliases }] }].
export const getTopics = () => request('/api/topics')
// Asks whether a technology we do not list is real: { valid: true, name } (canonical spelling) or { valid: false, suggestion }.
export const checkTechnology = (name) => request(`/api/topics/check?name=${encodeURIComponent(name)}`)

// Drills (PDR-003) live on the server. Each call returns the Drill as the user may see it:
// { id, technology, goalRole, goalLevel, questionCount, status, questionNumber, answered, messages, draft }.
// questionCount is 8, 10 or 12; without it the backend uses its default.
// queue: the technologies to wait after this Drill (E15); left out, the stored queue stays as it is.
export const startDrill = (technology, questionCount, queue) =>
  send('POST', '/api/sessions', { technology, questionCount, queue }, MODEL_CALL)
// The technologies waiting after the current Drill, next first: ['Git', 'Docker'].
export const getQueue = () => request('/api/sessions/queue')
export const currentDrill = () => request('/api/sessions/current') // null when there is none
export const getDrill = (id) => request(`/api/sessions/${id}`)
export const sendAnswer = (id, answer) => send('POST', `/api/sessions/${id}/turn`, { answer, pass: false }, MODEL_CALL)
export const passQuestion = (id) => send('POST', `/api/sessions/${id}/turn`, { pass: true }, MODEL_CALL)
export const previousQuestion = (id) => send('POST', `/api/sessions/${id}/back`)
export const closeDrill = (id) => send('POST', `/api/sessions/${id}/close`)

// { status: PENDING | DONE | FAILED, result, error }. 404 until the Drill is finished.
export const getEvaluation = (id) => request(`/api/sessions/${id}/evaluation`)

// Grades a FAILED result again from the stored transcript. Returns { status: 'PENDING', ... }; 409 unless it failed.
export const retryEvaluation = (id) => send('POST', `/api/sessions/${id}/evaluation/retry`)

// Resume Report (PDR-004). extractCv reads a PDF on the server and returns { text, pages }; nothing is saved
// until createReport. A report: { id, status: AWAITING_ANSWERS | EVALUATING | DONE | FAILED, error, createdAt,
// claims: [{ id, number, technology, label, claimedLevel, questions: [{ id, number, text, answer }],
//            verdict: HOLDS_UP | NOT_SHOWN | null, assessedLevel, feedback, cited }] }.
export const extractCv = (file) => {
  const body = new FormData()
  body.append('file', file)
  return request('/api/resume/extract', { method: 'POST', body })
}
export const createReport = (text) => send('POST', '/api/resume/reports', { text }, MODEL_CALL)
export const listReports = () => request('/api/resume/reports')
export const getReport = (id) => request(`/api/resume/reports/${id}`)
// answers: [{ questionId, answer }]; a blank answer means skipped
export const sendReportAnswers = (id, answers) => send('POST', `/api/resume/reports/${id}/answers`, { answers })
export const retryReport = (id) => send('POST', `/api/resume/reports/${id}/retry`)
export const deleteReport = (id) => send('DELETE', `/api/resume/reports/${id}`)

// { goal, skills: [{ technology, level, goalLevel, confidence, drills, status, ... }], suggestion }
export const getSkillCard = () => request('/api/skill-card')

// Share Skill Card. { token } or { token: null } when sharing is off. enableShare keeps a live token;
// after disableShare the old link answers 404 and the next enableShare makes a new one.
export const getShare = () => request('/api/skill-card/share')
export const enableShare = () => send('POST', '/api/skill-card/share')
export const disableShare = () => send('DELETE', '/api/skill-card/share')
// Public, no login. { name, generatedAt, profile, roles: [{ role, skills, chart }] }; 404 for an unknown or revoked link.
export const getSharedCard = (token) => request(`/api/shared/skill-card/${encodeURIComponent(token)}`)
export const shareUrl = (token) => `${window.location.origin}${window.location.pathname}#/s/${token}`

// Saves the shared card as skill-card-<name>.json.
export function saveCardJson(card) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(card, null, 2)], { type: 'application/json' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: `skill-card-${card.name}.json` })
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
