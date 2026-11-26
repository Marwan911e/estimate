import { expect, test } from 'vitest'
import { starterSet } from './starterSets.js'

test('a Junior DevOps starts with the basics, not Kubernetes', () => {
  expect(starterSet('DevOps', 'Junior')).toEqual(['Linux', 'Git', 'Docker'])
})

test('every role and level has a starter set of three technologies', () => {
  for (const role of ['Frontend', 'Backend', 'DevOps', 'Product']) {
    for (const level of ['Junior', 'Mid-level', 'Senior']) {
      expect(starterSet(role, level)).toHaveLength(3)
    }
  }
})

test('an unknown role or level has no starter set', () => {
  expect(starterSet('Mobile', 'Junior')).toEqual([])
  expect(starterSet('DevOps', null)).toEqual([])
})
