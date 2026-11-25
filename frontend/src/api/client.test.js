import { afterEach, expect, test, vi } from 'vitest'
import { startDrill } from './client.js'

afterEach(() => {
  vi.unstubAllGlobals()
})

test('starting a Drill sends the technology and the chosen number of questions', async () => {
  vi.stubGlobal('document', { cookie: 'XSRF-TOKEN=token' })
  const fetch = vi.fn().mockResolvedValue(new Response('{}', { status: 201 }))
  vi.stubGlobal('fetch', fetch)

  await startDrill('Java', 10)

  expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ technology: 'Java', questionCount: 10 })
})
