import { LEVEL_STEPS } from '../constants/levels.js'

// Four steps from Beginner to Senior: filled up to the user's level,
// the Goal step drawn as a dashed orange box.
// "Junior+" sits on the Junior step (between Junior and Mid-level).
// Under each step: its name, then the "you" / "Goal" markers on their own line,
// so labels never collide. In narrow containers only the marked steps keep a name (app.css).
export default function LevelScale({ level, goal }) {
  const step = (l) => LEVEL_STEPS.indexOf((l ?? '').replace(/\+$/, ''))
  const you = step(level)
  const target = step(goal)
  return (
    <div className="level-scale" role="img" aria-label={`Level scale: you are ${level}, your Goal is ${goal}`}>
      <div className="level-scale__bar">
        {LEVEL_STEPS.map((l, i) => {
          let cls = 'level-scale__seg'
          if (i <= you) cls += ' level-scale__seg--you'
          else if (i === target) cls += ' level-scale__seg--goal'
          return <div key={l} className={cls} />
        })}
      </div>
      <div className="level-scale__labels" aria-hidden="true">
        {LEVEL_STEPS.map((l, i) => (
          <span key={l} className={`level-scale__step${i === you || i === target ? ' level-scale__step--marked' : ''}`}>
            <span className="level-scale__name">{i === you ? level : l}</span>
            {(i === you || i === target) && (
              <span className="level-scale__tags">
                {i === you && <span className="level-scale__you">you</span>}
                {i === target && <span className="level-scale__goal">Goal</span>}
              </span>
            )}
          </span>
        ))}
      </div>
    </div>
  )
}
