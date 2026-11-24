import { useState } from 'react'
import { useRouter } from '../router.jsx'
import { useGoal } from '../goal.jsx'
import { GoalHexIcon } from '../components/Icons.jsx'
import { LEVELS, levelDefinitions, roles, user } from '../data/mock.js'

export default function Goal() {
  const { navigate } = useRouter()
  const { goal, setGoal } = useGoal()
  const [role, setRole] = useState(goal.role)
  const [level, setLevel] = useState(goal.level)
  const [picked, setPicked] = useState(goal.techs)

  const current = roles.find((r) => r.name === role)

  const pickRole = (r) => {
    setRole(r.name)
    setPicked(r.name === 'Frontend' ? ['React'] : [r.techs[0]])
  }
  const toggleTech = (t) => setPicked((p) => (p.includes(t) ? p.filter((x) => x !== t) : [...p, t]))

  const start = () => {
    setGoal({ role, level, techs: picked })
    navigate('/drill')
  }

  const n = picked.length

  return (
    <div className="row">
      <div className="col-main stack stack--lg">
        <div className="stack stack--xs">
          <p className="kicker">New Drill · Step 1 of 2</p>
          <h1 className="h1">Set a Goal for this Drill</h1>
          <p className="lead">Pick the role and level you are aiming for. Your result is compared with this Goal, so you see exactly how far you are from it.</p>
        </div>

        <section className="stack stack--sm" aria-labelledby="g-role">
          <h2 id="g-role" className="label">
            1. Role
          </h2>
          <div className="choice-grid">
            {roles.map((r) => (
              <button key={r.name} type="button" className="choice-card" aria-pressed={r.name === role} onClick={() => pickRole(r)}>
                <span className="choice-card__title">{r.name}</span>
                <span className="small">{r.desc}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="stack stack--sm" aria-labelledby="g-level">
          <h2 id="g-level" className="label">
            2. Target level
          </h2>
          <div className="segmented">
            {LEVELS.map((l) => (
              <button key={l} type="button" aria-pressed={l === level} onClick={() => setLevel(l)}>
                {l}
              </button>
            ))}
          </div>
          <p className="callout callout--plain">
            <strong>{level} in React means:</strong> {levelDefinitions[level]}
          </p>
        </section>

        <section className="stack stack--sm" aria-labelledby="g-tech">
          <div className="spread">
            <h2 id="g-tech" className="label">
              3. Technologies
            </h2>
            <span className="small">Dashed = found on your GitHub</span>
          </div>
          <div className="cluster" style={{ gap: 10 }}>
            {current.techs.map((t) => {
              const on = picked.includes(t)
              const fromGithub = user.githubTechs.includes(t)
              return (
                <button key={t} type="button" className={'chip' + (fromGithub ? ' chip--github' : '')} aria-pressed={on} onClick={() => toggleTech(t)}>
                  {on ? '✓ ' : ''}
                  {t}
                </button>
              )
            })}
          </div>
          <p className="small">A Drill never mixes topics. Pick several and each one becomes its own Drill.</p>
        </section>
      </div>

      <aside className="card col-side">
        <h2 className="h2">Your Goal</h2>
        <div className="goal-badge">
          <GoalHexIcon />
          {level} {role}
        </div>
        <dl className="facts">
          <dt>Drills</dt>
          <dd>{n === 0 ? '—' : n === 1 ? '1 Drill' : `${n} Drills, one technology each`}</dd>
          <dt>Starting with</dt>
          <dd>{n ? picked[0] : '—'}</dd>
          <dt>Per Drill</dt>
          <dd>8–10 questions · about 15 min</dd>
          <dt>Answers</dt>
          <dd>Multiple choice, written or voice</dd>
        </dl>
        <p className="callout callout--muted hide-mobile">
          Questions adapt: a strong answer leads to a harder question, a weak one to an easier one. You can <strong>Pass</strong> any question without penalty.
        </p>
        <button type="button" className="btn btn--primary btn--block" disabled={n === 0} onClick={start} style={{ height: 50, fontSize: 16 }}>
          {n === 0 ? 'Pick at least one technology' : `Start Drill: ${picked[0]}`}
        </button>
      </aside>
    </div>
  )
}
