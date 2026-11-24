import { useState } from 'react'
import { Link } from '../router.jsx'
import HexChart, { HexLegend } from '../components/HexChart.jsx'
import { LEVELS, roles, skillCard } from '../data/mock.js'

export default function SkillCard() {
  const [role, setRole] = useState('Frontend')
  const [open, setOpen] = useState(2)
  const goal = skillCard.goalLevel

  return (
    <>
      <div className="spread" style={{ alignItems: 'flex-end', gap: 16 }}>
        <div className="stack stack--xs">
          <h1 className="h1">Your Skill Card</h1>
          <p className="muted">
            Current level on each skill, drawn over your Goal: <span className="goal-text">Mid-level Frontend</span>
          </p>
        </div>
        <div className="toggle-group toggle-group--scroll" role="group" aria-label="Role">
          {roles.map((r) => (
            <button key={r.name} type="button" aria-pressed={r.name === role} onClick={() => setRole(r.name)}>
              {r.name}
            </button>
          ))}
        </div>
      </div>

      {role !== 'Frontend' ? (
        <section className="card card--dashed">
          <h2 className="h2">No {role} Drills yet</h2>
          <p className="muted">Each role has its own Skill Card with six skills. Take a {role} Drill to start this one.</p>
          <Link to="/goal" className="btn btn--primary">
            Start a {role} Drill
          </Link>
        </section>
      ) : (
        <>
          <div className="row row--stretch">
            <section className="card col-half" aria-label="Frontend Skill Card chart">
              <HexChart skills={skillCard.skills} goalLevel={goal} selected={open} />
              <HexLegend />
              <p className="small">Rings: Beginner, Junior, Mid-level, Senior. The space between blue and the dashed outline is your gap.</p>
            </section>

            <section className="card col-half" style={{ gap: 10 }}>
              <h2 className="h2">Skills</h2>
              <div className="xlist">
                {skillCard.skills.map((s, i) => {
                  const on = open === i
                  const assessed = s.level > 0
                  const gap = goal - s.level
                  return (
                    <div key={s.name} className={'xrow' + (on ? ' is-open' : '')}>
                      <button type="button" className="xrow__btn skrow" aria-expanded={on} onClick={() => setOpen(on ? -1 : i)}>
                        <span className="stack" style={{ gap: 2 }}>
                          <span style={{ fontWeight: 600 }}>{s.name}</span>
                          <span className="small">
                            {!assessed ? 'Grey on the card · take a Drill to fill it' : gap > 0 ? `${gap} level to Goal` : 'At Goal'}
                          </span>
                        </span>
                        <span className={'pill pill--sm ' + (assessed ? 'pill--accent' : 'pill--dashed')}>{assessed ? LEVELS[s.level - 1] : 'Not assessed'}</span>
                      </button>
                      {on && (
                        <div className="xrow__body stack stack--sm">
                          {s.techs.map((t) => (
                            <div key={t.name} className="tech-row">
                              <span className="stack" style={{ gap: 2 }}>
                                <strong style={{ color: 'var(--text)' }}>{t.name}</strong>
                                <span className="small">{t.meta}</span>
                              </span>
                              <span className="cluster" style={{ gap: 12 }}>
                                <strong className={t.level ? 'accent-text' : 'small'}>{t.level ? LEVELS[t.level - 1] : 'Not assessed'}</strong>
                                <Link to={t.done ? '/result' : '/goal'}>{t.done ? 'See answers' : 'Start Drill'}</Link>
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </section>
          </div>

          <div className="row row--stretch">
            <section className="card col-main">
              <div className="stack stack--xs">
                <h2 className="h2">Training Plan</h2>
                <p className="small">Topics to learn next, ordered by the gap to your Goal. Built from weak answers and Passes.</p>
              </div>
              <ol className="plan-grid">
                {skillCard.trainingPlan.map((t, i) => (
                  <li key={t.title}>
                    <span className="mono accent-text" style={{ fontSize: 12 }}>
                      {String(i + 1).padStart(2, '0')} · {t.area}
                    </span>
                    <strong>{t.title}</strong>
                    <span className="small">{t.meta}</span>
                  </li>
                ))}
              </ol>
            </section>
            <section className="card card--inverse col-side">
              <p className="kicker kicker--caps">Suggested next Drill</p>
              <h2 className="h2" style={{ fontSize: 26 }}>
                Jest
              </h2>
              <p>Testing is still grey, and it’s on your GitHub. One Drill fills it in.</p>
              <Link to="/goal" className="btn btn--light btn--block" style={{ marginTop: 'auto' }}>
                Start Jest Drill
              </Link>
            </section>
          </div>
        </>
      )}
    </>
  )
}
