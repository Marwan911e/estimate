import { expect, test } from 'vitest'
import { cleanUsername } from './username.js'

test('a valid username is left alone', () => {
  expect(cleanUsername('anna.example_1-x')).toEqual({ value: 'anna.example_1-x', hint: null })
})

test('an email address keeps the part before the @ and explains why', () => {
  const result = cleanUsername('anna.example@mail.test')

  expect(result.value).toBe('anna.example')
  expect(result.hint).toContain('email')
})

test('typing the @ at the end of a name drops only the @', () => {
  expect(cleanUsername('anna@').value).toBe('anna')
})

test('other characters are removed and named in the hint', () => {
  const result = cleanUsername('an na!#ü')

  expect(result.value).toBe('anna')
  expect(result.hint).toContain('letters, digits')
})

test('upper case is allowed because the backend ignores case', () => {
  expect(cleanUsername('Anna').value).toBe('Anna')
})
