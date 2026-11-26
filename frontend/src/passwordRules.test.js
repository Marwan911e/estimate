import { expect, test } from 'vitest'
import { RULES, RULES_ERROR, meetsRules, visibleError } from './passwordRules.js'

const number = RULES.find((r) => r.label === 'A number')

test('a non-Latin digit counts as a number, as it does on the server', () => {
  expect(number.test('Passwort!۱')).toBe(true)
})

test('a password needs length, an uppercase letter, a number and a symbol', () => {
  expect(meetsRules('Abcdef1!')).toBe(true)
  for (const weak of ['Abc1!', 'abcdef1!', 'Abcdefg!', 'Abcdefg1']) expect(meetsRules(weak)).toBe(false)
})

test('the rules error disappears once the password meets all rules', () => {
  expect(visibleError(RULES_ERROR, 'weak')).toBe(RULES_ERROR)
  expect(visibleError(RULES_ERROR, 'Abcdef1!')).toBe(null)
})

test('other errors stay, whatever the password is', () => {
  expect(visibleError('That username is taken.', 'Abcdef1!')).toBe('That username is taken.')
  expect(visibleError(null, '')).toBe(null)
})
