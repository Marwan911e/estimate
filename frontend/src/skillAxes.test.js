import { expect, test } from 'vitest'
import { strongestAxes } from './skillAxes.js'

const s = (technology, level, drills = 1) => ({ technology, level, drills })

test('five axes, strongest assessed first, ties by Drills then name', () => {
  const axes = strongestAxes([
    s('Go', null),
    s('Java', 'Junior'),
    s('SQL', 'Senior'),
    s('React', 'Junior', 3),
    s('CSS', 'Junior', 3),
    s('Git', 'Mid-level+'),
    s('Docker', 'Beginner'),
    s('Rust', 'Beginner', 0),
  ])
  expect(axes.map((a) => a.name)).toEqual(['SQL', 'Git', 'CSS', 'React', 'Java'])
})

test('fewer than five assessed: the rest are empty, never not-assessed technologies', () => {
  const axes = strongestAxes([s('Go', null), s('Java', 'Junior+')])
  expect(axes).toHaveLength(5)
  expect(axes[0]).toMatchObject({ name: 'Java', level: 2.5, label: 'Junior+' })
  expect(axes.slice(1).every((a) => a.name === '' && a.level === 0)).toBe(true)
  expect(strongestAxes([])).toHaveLength(5)
})
