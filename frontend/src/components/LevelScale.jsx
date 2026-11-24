import { LEVELS } from '../data/mock.js'

// Four steps from Beginner to Senior: filled up to the user's level,
// the Goal step drawn as a dashed orange box.
// "Junior+" sits on the Junior step (between Junior and Mid-level).
export default function LevelScale({ level, goal }) {
  const step = (l) => LEVELS.indexOf((l ?? '').replace(/\+$/, ''))
  const you = step(level)
  const target = step(goal)
  return (
    <div className="level-scale" role="img" aria-label={`Level scale: you are ${level}, your Goal is ${goal}`}>
      <div className="level-scale__bar">
        {LEVELS.map((l, i) => {
          let cls = 'level-scale__seg'
          if (i <= you) cls += ' level-scale__seg--you'
          else if (i === target) cls += ' level-scale__seg--goal'
          return <div key={l} className={cls} />
        })}
      </div>
      <div className="level-scale__labels">
        {LEVELS.map((l, i) => (
          <span key={l} className={i === you ? 'level-scale__you' : i === target ? 'level-scale__goal' : undefined}>
            {i === you && level !== l ? level : l}
            {i === you && ' · you'}
            {i === target && ' · Goal'}
          </span>
        ))}
      </div>
    </div>
  )
}
