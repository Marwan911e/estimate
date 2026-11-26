import { expect, test } from 'vitest'
import { clearPicks, loadPicks, savePicks } from './drillPicks.js'

function fakeStorage() {
  const map = new Map()
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  }
}

test('every technology found on GitHub is preselected, most used first', () => {
  const storage = fakeStorage()
  savePicks(['TypeScript', 'Java', 'Python', 'Go', 'Docker', 'HTML & CSS', 'Linux'], storage)

  expect(loadPicks(null, storage)).toEqual(['TypeScript', 'Java', 'Python', 'Go', 'Docker', 'HTML & CSS', 'Linux'])
})

test('a technology picked on the landing page comes first and is not listed twice', () => {
  const storage = fakeStorage()
  savePicks(['Java', 'React'], storage)

  expect(loadPicks('React', storage)).toEqual(['React', 'Java'])
  expect(loadPicks('Go', fakeStorage())).toEqual(['Go'])
})

test('the picks are used once', () => {
  const storage = fakeStorage()
  savePicks(['Java'], storage)
  clearPicks(storage)

  expect(loadPicks(null, storage)).toEqual([])
})

test('an analysis that finds nothing replaces older picks', () => {
  const storage = fakeStorage()
  savePicks(['Java'], storage)
  savePicks([], storage)

  expect(loadPicks(null, storage)).toEqual([])
})

test('blocked or broken storage preselects nothing', () => {
  const blocked = {
    getItem: () => {
      throw new Error('blocked')
    },
    setItem: () => {
      throw new Error('blocked')
    },
    removeItem: () => {
      throw new Error('blocked')
    },
  }
  expect(() => savePicks(['Java'], blocked)).not.toThrow()
  expect(() => clearPicks(blocked)).not.toThrow()
  expect(loadPicks(null, blocked)).toEqual([])

  const broken = fakeStorage()
  broken.setItem('estimate:drill-picks', '{not json')
  expect(loadPicks(null, broken)).toEqual([])
})
