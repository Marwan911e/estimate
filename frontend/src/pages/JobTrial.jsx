import { useState } from 'react'
import { Link } from '../router.jsx'
import { LEVELS, jobTrial } from '../data/mock.js'

export default function JobTrial() {
  const [gapsOnly, setGapsOnly] = useState(false)
  const [ad, setAd] = useState(jobTrial.ad)

  const reqs = jobTrial.requirements
  const met = reqs.filter((r) => r.you >= r.req).length
  const fit = Math.round((met / reqs.length) * 100)
  const biggest = [...reqs].sort((a, b) => b.req - b.you - (a.req - a.you))[0]
  const shown = gapsOnly ? reqs.filter((r) => r.you < r.req) : reqs

  return (
    <>
      <div className="stack stack--xs">
        <h1 className="h1">Job Trial</h1>
        <p className="lead">Paste a job ad. We pick out the technical requirements, assess what your Skill Card doesn’t cover yet, and show your fit before you apply.</p>
      </div>

      <div className="row">
        <section className="card col-side">
          <div className="field">
            <label className="label" htmlFor="jt-ad">
              Job description
            </label>
            <textarea id="jt-ad" className="textarea" rows={12} value={ad} onChange={(e) => setAd(e.target.value)} style={{ fontSize: 14 }} />
          </div>
          <div className="stack stack--xs small">
            <span>{reqs.length} requirements found · role Frontend · level Mid-level</span>
            <span>Assessed in this Trial: TypeScript, Next.js</span>
            <span>Reused from your Skill Card: React, JavaScript, CSS</span>
          </div>
        </section>

        <section className="card col-main" style={{ gap: 20 }}>
          <div className="cluster" style={{ gap: 24 }}>
            <div className="stack stack--xs">
              <span className="kicker kicker--caps">Technical fit</span>
              <span className="big-number">{fit}%</span>
            </div>
            <div className="stack stack--sm" style={{ flex: '1 1 240px' }}>
              <div className="fit-bar" role="img" aria-label={`${met} of ${reqs.length} requirements met`}>
                {reqs.map((r) => (
                  <span key={r.tech} className={r.you < r.req ? 'is-gap' : undefined} />
                ))}
              </div>
              <span style={{ fontSize: 14, color: 'var(--text-2)' }}>
                <strong>
                  {met} of {reqs.length}
                </strong>{' '}
                requirements met at the required level. Biggest gap: <span className="goal-text">{biggest.tech}</span>.
              </span>
            </div>
          </div>

          <div className="spread" style={{ alignItems: 'center' }}>
            <h2 className="h2">Fit per requirement</h2>
            <button type="button" className="btn btn--secondary btn--sm" aria-pressed={gapsOnly} onClick={() => setGapsOnly(!gapsOnly)}>
              {gapsOnly ? 'Show all requirements' : 'Show only gaps'}
            </button>
          </div>

          <div className="stack stack--sm">
            {shown.map((r) => {
              const gap = r.req - r.you
              const ok = gap <= 0
              return (
                <div key={r.tech} className="req">
                  <span className="stack" style={{ gap: 2 }}>
                    <strong>{r.tech}</strong>
                    <span className="small">{r.source}</span>
                  </span>
                  <span className="stack stack--xs">
                    <span className="meter">
                      <span className="meter__fill" style={{ width: `${r.you * 25}%` }} />
                      <span className="meter__goal" style={{ left: `calc(${r.req * 25}% - 1px)` }} aria-hidden="true" />
                    </span>
                    <span className="small" style={{ color: 'var(--text-2)' }}>
                      You: <strong>{LEVELS[r.you - 1]}</strong> · Required: <span className="goal-text">{LEVELS[r.req - 1]}</span>
                    </span>
                  </span>
                  <span className={'pill pill--sm ' + (ok ? 'pill--accent-soft' : 'pill--goal')} style={{ justifySelf: 'start' }}>
                    {ok ? '✓ Met' : `✗ Gap: ${gap} ${gap === 1 ? 'level' : 'levels'}`}
                  </span>
                </div>
              )
            })}
          </div>

          <div className="cluster" style={{ gap: 12 }}>
            <Link to="/goal" className="btn btn--primary">
              Drill the biggest gap: {biggest.tech}
            </Link>
            <Link to="/skill-card" className="btn btn--secondary">
              Add gaps to Training Plan
            </Link>
          </div>
        </section>
      </div>
    </>
  )
}
