import { afterEach, expect, test, vi } from 'vitest'
import { QUEUE_KEY, readQueue, saveQueue } from './drillQueue.js'

const fakeStorage = (initial = {}) => {
  const data = { ...initial }
  return {
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => {
      data[k] = String(v)
    },
    data,
  }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

test('a saved queue is read back in order', () => {
  vi.stubGlobal('sessionStorage', fakeStorage())
  saveQueue(['Git', 'Docker'])
  expect(readQueue()).toEqual(['Git', 'Docker'])
})

test('nothing saved is an empty queue', () => {
  vi.stubGlobal('sessionStorage', fakeStorage())
  expect(readQueue()).toEqual([])
})

test('a broken or foreign value is an empty queue', () => {
  vi.stubGlobal('sessionStorage', fakeStorage({ [QUEUE_KEY]: '{not json' }))
  expect(readQueue()).toEqual([])
  vi.stubGlobal('sessionStorage', fakeStorage({ [QUEUE_KEY]: '"Docker"' }))
  expect(readQueue()).toEqual([])
  vi.stubGlobal('sessionStorage', fakeStorage({ [QUEUE_KEY]: '["Git", 3, null]' }))
  expect(readQueue()).toEqual(['Git'])
})

test('blocked storage neither throws nor queues', () => {
  vi.stubGlobal('sessionStorage', {
    getItem: () => {
      throw new Error('blocked')
    },
    setItem: () => {
      throw new Error('blocked')
    },
  })
  expect(() => saveQueue(['Git'])).not.toThrow()
  expect(readQueue()).toEqual([])
})
