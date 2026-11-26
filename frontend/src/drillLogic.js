import { LEVELS } from './constants/levels.js'

// One plain sentence comparing the measured level with the Goal, or null for an unknown level (Result page).
// Steps count whole levels (Junior → Mid-level is one step); a "+" level one step short is "almost there".
export function goalVerdict(level, goal) {
  const you = LEVELS.indexOf(level)
  const target = LEVELS.indexOf(goal)
  if (you < 0 || target < 0) return null
  if (you === target) return { reached: true, text: `You reached your Goal: ${goal}.` }
  if (you > target) return { reached: true, text: `You are ${level}. Your Goal was ${goal}: you passed it.` }
  const whole = (l) => LEVELS.filter((x) => !x.endsWith('+')).indexOf(l.replace(/\+$/, ''))
  const steps = whole(goal) - whole(level)
  const togo = steps <= 1 ? (level.endsWith('+') ? 'almost there' : 'one step to go') : `${steps} steps to go`
  return { reached: false, text: `You are ${level}. Your Goal is ${goal}: ${togo}.` }
}

// Whether the interviewer message at index i repeats an earlier question with the same number (Drill page):
// 'same' (word for word), 'reworded', or null when it is the first time that question is asked.
export function repeatOf(messages, i) {
  const m = messages[i]
  const earlier = messages.slice(0, i).findLast((e) => e.role === 'assistant' && e.questionNumber === m.questionNumber)
  if (!earlier) return null
  return earlier.content.trim() === m.content.trim() ? 'same' : 'reworded'
}
