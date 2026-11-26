import { afterEach, expect, test, vi } from 'vitest'
import {
  AUTH_EXPIRED_EVENT,
  DEFAULT_TIMEOUT_MS,
  MODEL_TIMEOUT_MS,
  createReport,
  currentDrill,
  deleteAccount,
  extractCv,
  getQueue,
  login,
  retryEvaluation,
  sendAnswer,
  startDrill,
} from './client.js'

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

test('retrying a failed evaluation posts to its retry endpoint', async () => {
  vi.stubGlobal('document', { cookie: 'XSRF-TOKEN=token' })
  const fetch = vi.fn().mockResolvedValue(new Response('{"status":"PENDING"}', { status: 202 }))
  vi.stubGlobal('fetch', fetch)

  const result = await retryEvaluation('abc')

  expect(fetch.mock.calls[0][0]).toBe('/api/sessions/abc/evaluation/retry')
  expect(fetch.mock.calls[0][1].method).toBe('POST')
  expect(result.status).toBe('PENDING')
})

test('an error answer carries the backend message and status (e.g. the daily limit)', async () => {
  vi.stubGlobal('document', { cookie: 'XSRF-TOKEN=token' })
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{"error":"Daily limit reached"}', { status: 429 })))

  await expect(startDrill('Java')).rejects.toMatchObject({ status: 429, message: 'Daily limit reached' })
})

test('deleting the account posts the password and surfaces a wrong password', async () => {
  vi.stubGlobal('document', { cookie: 'XSRF-TOKEN=token' })
  const fetch = vi.fn().mockResolvedValue(new Response('{"error":"Wrong password."}', { status: 400 }))
  vi.stubGlobal('fetch', fetch)

  await expect(deleteAccount('nope')).rejects.toMatchObject({ status: 400, message: 'Wrong password.' })
  expect(fetch.mock.calls[0][0]).toBe('/api/account/delete')
  expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ password: 'nope' })
})

test('uploading a CV sends multipart form data without a JSON content type', async () => {
  vi.stubGlobal('document', { cookie: 'XSRF-TOKEN=token' })
  const fetch = vi.fn().mockResolvedValue(new Response('{"text":"hello","pages":1}', { status: 200 }))
  vi.stubGlobal('fetch', fetch)

  const result = await extractCv(new Blob(['%PDF-1.7'], { type: 'application/pdf' }))

  expect(fetch.mock.calls[0][0]).toBe('/api/resume/extract')
  expect(fetch.mock.calls[0][1].body).toBeInstanceOf(FormData)
  expect(fetch.mock.calls[0][1].headers['Content-Type']).toBeUndefined()
  expect(result.pages).toBe(1)
})

test('creating a report posts the confirmed text', async () => {
  vi.stubGlobal('document', { cookie: 'XSRF-TOKEN=token' })
  const fetch = vi.fn().mockResolvedValue(new Response('{"id":"r1"}', { status: 201 }))
  vi.stubGlobal('fetch', fetch)

  await createReport('my cv text')

  expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ text: 'my cv text' })
})

test('a dropped connection gives a readable message and is marked as a network error', async () => {
  vi.stubGlobal('document', { cookie: 'XSRF-TOKEN=token' })
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))

  await expect(startDrill('Java')).rejects.toMatchObject({ network: true, message: 'Cannot reach the server. Check your connection and try again.' })
})

test('an expired session (401) tells the app to show the login, but a wrong password does not', async () => {
  vi.stubGlobal('document', { cookie: 'XSRF-TOKEN=token' })
  const dispatch = vi.fn()
  vi.stubGlobal('window', { dispatchEvent: dispatch })
  vi.stubGlobal('fetch', vi.fn().mockImplementation(() => Promise.resolve(new Response('', { status: 401 }))))

  await expect(startDrill('Java')).rejects.toMatchObject({ status: 401, message: 'Your session has expired. Please log in again.' })
  expect(dispatch).toHaveBeenCalledTimes(1)
  expect(dispatch.mock.calls[0][0].type).toBe(AUTH_EXPIRED_EVENT)

  dispatch.mockClear()
  await expect(login({ username: 'a', password: 'b' })).rejects.toMatchObject({ status: 401 })
  expect(dispatch).not.toHaveBeenCalled()
})

test('limits and proxy errors without a message from the backend are explained in plain words', async () => {
  vi.stubGlobal('document', { cookie: 'XSRF-TOKEN=token' })
  const answerWith = (status, body) => vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(body, { status })))

  answerWith(429, '')
  await expect(startDrill('Java')).rejects.toMatchObject({ status: 429, message: 'Too many requests. Please wait a moment and try again.' })
  answerWith(413, '')
  await expect(startDrill('Java')).rejects.toMatchObject({ status: 413, message: 'That is too large to send.' })
  answerWith(502, '<html>Bad Gateway</html>')
  await expect(startDrill('Java')).rejects.toMatchObject({ status: 502, message: 'Something went wrong on our side. Please try again in a moment.' })
  // The backend's own message always wins (409 while the interviewer is still answering).
  answerWith(409, '{"error":"The interviewer is still answering your previous message. Please wait a moment."}')
  await expect(startDrill('Java')).rejects.toMatchObject({ status: 409, message: expect.stringContaining('still answering') })
})

test('starting a Drill sends the technology and the chosen number of questions', async () => {
  vi.stubGlobal('document', { cookie: 'XSRF-TOKEN=token' })
  const fetch = vi.fn().mockResolvedValue(new Response('{}', { status: 201 }))
  vi.stubGlobal('fetch', fetch)

  await startDrill('Java', 10)

  expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ technology: 'Java', questionCount: 10 })
})

// A fetch that never answers and only ends when the request is aborted, like a stalled server.
function hangingFetch() {
  return vi.fn().mockImplementation(
    (url, options) =>
      new Promise((_, reject) => {
        options.signal.addEventListener('abort', () => reject(new DOMException('The operation was aborted.', 'AbortError')))
      }),
  )
}

test('a normal request that never gets an answer times out after 30 seconds with a readable message', async () => {
  vi.useFakeTimers()
  vi.stubGlobal('document', { cookie: '' })
  vi.stubGlobal('fetch', hangingFetch())

  const result = currentDrill()
  const assertion = expect(result).rejects.toMatchObject({ timeout: true, message: expect.stringContaining('took too long') })
  await vi.advanceTimersByTimeAsync(DEFAULT_TIMEOUT_MS)

  await assertion
})

test('a request that calls the AI model waits longer: not yet timed out after 30 seconds, timed out after 125', async () => {
  vi.useFakeTimers()
  vi.stubGlobal('document', { cookie: 'XSRF-TOKEN=token' })
  vi.stubGlobal('fetch', hangingFetch())
  let outcome = 'pending'

  const call = sendAnswer('abc', 'my answer').then(
    () => (outcome = 'resolved'),
    (error) => (outcome = error.timeout ? 'timeout' : 'other'),
  )
  await vi.advanceTimersByTimeAsync(DEFAULT_TIMEOUT_MS + 1000)
  expect(outcome).toBe('pending')

  await vi.advanceTimersByTimeAsync(MODEL_TIMEOUT_MS - DEFAULT_TIMEOUT_MS)
  await call
  expect(outcome).toBe('timeout')
})

test('the timer is cleared after an answer, so a finished request cannot time out later', async () => {
  vi.useFakeTimers()
  vi.stubGlobal('document', { cookie: '' })
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{"ok":true}', { status: 200 })))

  await expect(currentDrill()).resolves.toEqual({ ok: true })

  expect(vi.getTimerCount()).toBe(0)
})

test('the model timeout is longer than the backend budget (120 s) and shorter than the proxy wait (300 s)', () => {
  expect(MODEL_TIMEOUT_MS).toBeGreaterThan(120_000)
  expect(MODEL_TIMEOUT_MS).toBeLessThan(300_000)
})

test('a Drill start sends the queue only when one is given, and the queue is read from the server', async () => {
  vi.stubGlobal('document', { cookie: 'XSRF-TOKEN=token' })
  const fetch = vi.fn().mockImplementation(() => Promise.resolve(new Response('["Git"]', { status: 200 })))
  vi.stubGlobal('fetch', fetch)

  await startDrill('Linux', 10, ['Git', 'Docker'])
  await startDrill('Java')

  expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ technology: 'Linux', questionCount: 10, queue: ['Git', 'Docker'] })
  expect(JSON.parse(fetch.mock.calls[1][1].body)).toEqual({ technology: 'Java' })
  expect(await getQueue()).toEqual(['Git'])
  expect(fetch.mock.calls[2][0]).toBe('/api/sessions/queue')
})
