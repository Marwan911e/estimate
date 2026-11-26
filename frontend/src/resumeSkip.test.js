import { expect, test, vi } from 'vitest'
import { maySkip } from './resumeSkip.js'

test('an empty question is skipped without asking', () => {
  const ask = vi.fn()
  expect(maySkip('  ', ask)).toBe(true)
  expect(ask).not.toHaveBeenCalled()
})

test('a typed answer is only deleted after the candidate confirms', () => {
  expect(maySkip('I used permission classes', () => false)).toBe(false)
  expect(maySkip('I used permission classes', () => true)).toBe(true)
})
