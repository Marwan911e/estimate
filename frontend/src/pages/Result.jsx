import { useState } from 'react'
import { Link } from '../router.jsx'
import LevelScale from '../components/LevelScale.jsx'
import { useGoal } from '../goal.jsx'
import { LEVELS, drill, drillResult } from '../data/mock.js'

const PASS_SCORE = 0.7

export default function Result() {
  const { run } = useGoal()
  // A finished Qwen-graded Drill, or the prototype's mock result.
  const r = run ? { ...run.result, minutes: run.minutes } : drillResult
  const questions = run ? run.questions : drill.questions
  const gap = LEVELS.indexOf(r.goalLevel) - LEVELS.indexOf(r.level)
  const [open, setOpen] = useState(run ? 0 : 4)

  return (
    <>
      <section className="card card--row">
        <div className="col-half stack stack--sm">
          <p className="kicker">
            Drill result · {questions.length} questions · {r.minutes} min
          </p>
          <h1 className="h1 h1--xl">
            {r.technology}: <span className="accent-text">{r.level}</span>
          </h1>
          <p className="lead">
            Goal: <span className="goal-text">{r.goalLevel}</span> ·{' '}
            {gap > 0 ? `${gap} level${gap > 1 ? 's' : ''} to go` : 'Goal reached'}
          </p>
          <div className="cluster">
            <span className="pill pill--ok">Confidence: {r.confidence}</span>
            <span className="pill pill--neutral">
              {r.answered} answered · {r.passed} Pass
            </span>
          </div>
        </div>
        <div className="col-half">
          <LevelScale level={r.level} goal={r.goalLevel} />
        </div>
      </section>

      <div className="row">
        <div className="col-main stack stack--lg">
          <section className="card">
            <div className="stack stack--xs">
              <h2 className="h2">How this level was reached</h2>
              <p className="muted">
                Your level is the highest level where you passed at least 70% of the questions. An answer passes at a score of 0.7 or more. The black line marks 70%.
              </p>
            </div>
            {r.byLevel.map((l) => {
              const pct = Math.round((l.passedCount / l.asked) * 100)
              const ok = pct >= 70
              return (
                <div key={l.level} className="level-row">
                  <strong>{l.level}</strong>
                  <div className="meter">
                    <span className={'meter__fill' + (ok ? '' : ' meter__fill--weak')} style={{ width: `${Math.max(pct, 2)}%` }} />
                    <span className="meter__mark" style={{ left: '70%' }} aria-hidden="true" />
                  </div>
                  <span>
                    <strong>
                      {l.passedCount} of {l.asked}
                    </strong>{' '}
                    · {pct}% {ok ? <span className="ok-text">✓ passed</span> : <span className="small">{l.note}</span>}
                  </span>
                </div>
              )
            })}
          </section>

          <section className="card">
            <div className="spread">
              <h2 className="h2">Question by question</h2>
              <span className="small">Select a question to see the feedback</span>
            </div>
            <div className="xlist">
              {questions.map((q, i) => {
                const res = r.questions[i] ?? { score: null, feedback: '' }
                const isPass = res.score === null
                const on = open === i
                return (
                  <div key={i} className={'xrow' + (on ? ' is-open' : '')}>
                    <button type="button" className="xrow__btn qrow" aria-expanded={on} onClick={() => setOpen(on ? -1 : i)}>
                      <span className="mono small">{i + 1}</span>
                      <span className="stack" style={{ gap: 1 }}>
                        <span style={{ fontWeight: 500 }}>{q.topic}</span>
                        <span className="small">
                          {q.level} · {q.type === 'choice' ? 'Multiple choice' : 'Written'}
                        </span>
                      </span>
                      {isPass ? (
                        <span className="score">
                          <span className="pill pill--sm pill--goal">Pass</span>
                        </span>
                      ) : (
                        <span className="score">
                          <span className="score__bar">
                            <span
                              style={{
                                width: `${Math.max(res.score * 100, 4)}%`,
                                background: res.score >= PASS_SCORE ? 'var(--accent)' : 'var(--accent-weak)',
                              }}
                            />
                          </span>
                          <span className="score__num">{res.score.toFixed(1)}</span>
                        </span>
                      )}
                    </button>
                    {on && <p className="xrow__body">{res.feedback}</p>}
                  </div>
                )
              })}
            </div>
          </section>
        </div>

        <aside className="col-side stack stack--lg">
          <section className="card card--inverse">
            <div className="stack stack--xs">
              <h2 className="h2">Learn next</h2>
              <p className="small">From weak answers and Passes, biggest gap to your Goal first.</p>
            </div>
            <ol className="plan">
              {r.trainingPlan.map((t, i) => (
                <li key={t.title}>
                  <span className="plan__num">{String(i + 1).padStart(2, '0')}</span>
                  <span className="stack" style={{ gap: 2 }}>
                    <span className="plan__title">{t.title}</span>
                    <span className="plan__meta">{t.meta}</span>
                  </span>
                </li>
              ))}
            </ol>
            <Link to="/goal" className="btn btn--light btn--block">
              Start next Drill
            </Link>
          </section>

          <section className="card">
            <h2 className="h3">What changed on your Skill Card</h2>
            <div className="callout callout--muted stack stack--xs">
              <strong>{r.technology}</strong>
              <span className="cluster">
                <span className="pill pill--sm pill--dashed">not assessed</span>
                <span aria-hidden="true">→</span>
                <span className="pill pill--sm pill--accent">{r.level}</span>
              </span>
              <span className="small">Goal outline: {r.goalLevel}</span>
            </div>
            <Link to="/skill-card" className="btn btn--secondary btn--block">
              Open Skill Card
            </Link>
          </section>
        </aside>
      </div>
    </>
  )
}
