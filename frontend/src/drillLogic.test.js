import { expect, test } from 'vitest'
import { goalVerdict, repeatOf } from './drillLogic.js'

test('the Goal level exactly is reached', () => {
  expect(goalVerdict('Junior', 'Junior')).toEqual({ reached: true, text: 'You reached your Goal: Junior.' })
})

test('a level above the Goal passed it', () => {
  expect(goalVerdict('Senior', 'Mid-level')).toEqual({
    reached: true,
    text: 'You are Senior. Your Goal was Mid-level: you passed it.',
  })
})

test('steps count whole levels', () => {
  expect(goalVerdict('Beginner', 'Mid-level').text).toBe('You are Beginner. Your Goal is Mid-level: 2 steps to go.')
  expect(goalVerdict('Junior', 'Mid-level').text).toBe('You are Junior. Your Goal is Mid-level: one step to go.')
})

test('a "+" level one step short is almost there', () => {
  expect(goalVerdict('Junior+', 'Mid-level')).toEqual({
    reached: false,
    text: 'You are Junior+. Your Goal is Mid-level: almost there.',
  })
})

test('an unknown level has no verdict', () => {
  expect(goalVerdict('Expert', 'Junior')).toBeNull()
  expect(goalVerdict('Junior', undefined)).toBeNull()
})

const q = (questionNumber, content) => ({ role: 'assistant', questionNumber, content })
const a = (questionNumber) => ({ role: 'user', questionNumber, content: 'what?' })

test('a question asked again word for word is the same, otherwise reworded', () => {
  const messages = [q(1, 'What is a container?'), a(1), q(1, ' What is a container? '), a(1), q(1, 'Put simply: what is a container?')]
  expect(repeatOf(messages, 0)).toBeNull()
  expect(repeatOf(messages, 2)).toBe('same')
  expect(repeatOf(messages, 4)).toBe('reworded')
})

test('a new question number is not a repeat', () => {
  expect(repeatOf([q(1, 'A?'), a(1), q(2, 'A?')], 2)).toBeNull()
})
