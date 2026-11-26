import { expect, test } from 'vitest'
import { strongestAxes } from './skillAxes.js'

const s = (technology, level, drills = 1) => ({ technology, level, drills })

test('six axes, strongest assessed first (ties by Drills then name), then not-assessed ones', () => {
  const axes = strongestAxes([
    s('Go', null, 0),
    s('Java', 'Junior'),
    s('SQL', 'Senior'),
    s('React', 'Junior', 3),
    s('CSS', 'Junior', 3),
    s('Git', 'Mid-level+'),
    s('Docker', 'Beginner'),
  ])
  expect(axes.map((a) => a.name)).toEqual(['SQL', 'Git', 'CSS', 'React', 'Java', 'Docker'])
})

test('free axes take not-assessed technologies at level 0, then stay blank', () => {
  const axes = strongestAxes([s('Go', null, 0), s('Java', 'Junior+')])
  expect(axes).toHaveLength(6)
  expect(axes[0]).toMatchObject({ name: 'Java', level: 2.5, label: 'Junior+' })
  expect(axes[1]).toMatchObject({ name: 'Go', level: 0 })
  expect(axes.slice(2).every((a) => a.name === '')).toBe(true)
  expect(strongestAxes([])).toHaveLength(6)
})
