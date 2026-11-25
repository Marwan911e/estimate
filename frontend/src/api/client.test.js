import { afterEach, expect, test, vi } from 'vitest'
import { createReport, deleteAccount, extractCv, retryEvaluation, startDrill } from './client.js'

afterEach(() => {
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

test('starting a Drill sends the technology and the chosen number of questions', async () => {
  vi.stubGlobal('document', { cookie: 'XSRF-TOKEN=token' })
  const fetch = vi.fn().mockResolvedValue(new Response('{}', { status: 201 }))
  vi.stubGlobal('fetch', fetch)

  await startDrill('Java', 10)

  expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ technology: 'Java', questionCount: 10 })
})
