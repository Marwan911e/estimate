import { useState } from 'react'
import { Link } from '../router.jsx'
import { resumeReport } from '../data/mock.js'

export default function ResumeReport() {
  const [open, setOpen] = useState(4)
  const claims = resumeReport.claims
  const ok = claims.filter((c) => c.ok).length
  const notYet = claims.filter((c) => !c.ok)

  return (
    <>
      <div className="stack stack--xs">
        <h1 className="h1">Resume Report</h1>
        <p className="lead">We ask about the experience your resume claims, at the level it implies, and show which claims hold up in an interview.</p>
      </div>

      <section className="card card--tight file-card">
        <span className="file-icon" aria-hidden="true">
          PDF
        </span>
        <span className="stack" style={{ gap: 2, flex: '1 1 220px' }}>
          <strong>{resumeReport.file.name}</strong>
          <span className="small">
            {resumeReport.file.pages} pages · {claims.length} claims found
          </span>
        </span>
        <span className="cluster">
          <button type="button" className="btn btn--secondary btn--sm">
            Upload new version
          </button>
          <button type="button" className="btn btn--secondary btn--sm hide-mobile">
            Paste text instead
          </button>
        </span>
      </section>

      <div className="row">
        <section className="col-main stack">
          <div className="spread">
            <h2 className="h1" style={{ fontSize: 30 }}>
              <span className="accent-text">
                {ok} of {claims.length}
              </span>{' '}
              claims hold up
            </h2>
            <span className="small">Select a claim to see what was asked</span>
          </div>
          <div className="stack stack--sm">
            {claims.map((c, i) => {
              const on = open === i
              return (
                <div key={c.claim} className={'claim' + (on ? ' is-open' : '')}>
                  <button type="button" className="claim__btn" aria-expanded={on} onClick={() => setOpen(on ? -1 : i)}>
                    <span className="spread" style={{ width: '100%', alignItems: 'center' }}>
                      <span className="small" style={{ fontWeight: 600, color: 'var(--text-2)' }}>
                        {c.tech}
                      </span>
                      <span className={'pill pill--sm ' + (c.ok ? 'pill--accent-soft' : 'pill--goal')}>{c.ok ? '✓ Holds up' : '✗ Not yet'}</span>
                    </span>
                    <span className="claim__quote">“{c.claim}”</span>
                    <span className="small">
                      Claimed <strong style={{ color: 'var(--text-2)' }}>{c.claimed}</strong> · Assessed <strong style={{ color: 'var(--text)' }}>{c.assessed}</strong>
                    </span>
                  </button>
                  {on && (
                    <div className="claim__detail">
                      <strong>Asked: “{c.question}”</strong>
                      <span style={{ color: 'var(--text-2)' }}>{c.feedback}</span>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </section>

        <aside className="col-side stack">
          <section className="card">
            <h2 className="h3">Before your next interview</h2>
            <p className="muted">
              {notYet.length} claims don’t hold up yet. Either study them or soften the wording on your resume.
            </p>
            <ul className="stack stack--sm">
              {notYet.map((c) => (
                <li key={c.tech} className="callout callout--goal" style={{ fontSize: 14 }}>
                  <strong>{c.tech}:</strong> {c.claim}
                </li>
              ))}
            </ul>
            <Link to="/goal" className="btn btn--primary btn--block">
              Drill {notYet[0].tech}
            </Link>
          </section>
          <section className="card">
            <h2 className="h3">Skill Cards updated</h2>
            <p className="muted">Testing is no longer grey on your Frontend card. Node.js, PostgreSQL and Docker start your Backend and DevOps cards.</p>
            <Link to="/skill-card" className="btn btn--secondary btn--block">
              Open Skill Card
            </Link>
          </section>
        </aside>
      </div>
    </>
  )
}
