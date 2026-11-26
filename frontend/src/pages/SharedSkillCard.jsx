import { useEffect, useState } from 'react'
import { Link, useRouter } from '../router.jsx'
import { getSharedCard, saveCardJson } from '../api/client.js'
import { ThemeToggle } from '../components/Layout.jsx'
import { BracesIcon, ChevronRightIcon, DownloadIcon, LogoMark } from '../components/Icons.jsx'
import HexChart from '../components/HexChart.jsx'
import TechLogo from '../components/TechLogo.jsx'
import { RING, strongestAxes } from '../skillAxes.js'

const cap = (w) => (w ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : '–')
const SCALE = ['Beginner', 'Junior', 'Mid-level', 'Senior']
const byLevel = (a, b) => (RING[b.level] ?? 0) - (RING[a.level] ?? 0) || (b.drills ?? 0) - (a.drills ?? 0)
const date = (iso) => (iso ? new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '–')

// Public, read-only Skill Card at #/s/<token>. "?print" opens the print dialog (Download PDF from the owner's dialog).
export default function SharedSkillCard() {
  const { path } = useRouter()
  const [token, query] = path.slice('/s/'.length).split('?')
  const [card, setCard] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    getSharedCard(token)
      .then((c) => {
        setCard(c)
        document.title = `${c.name} · Skill Card`
      })
      .catch((e) => setError(e.status === 404 ? 'This link does not work any more. Ask the person for a new one.' : e.message))
  }, [token])

  useEffect(() => {
    if (card && query === 'print') setTimeout(() => window.print(), 300) // let the chart paint first
  }, [card, query])

  // The PDF shows everything: open every disclosure for printing, then put each back as it was.
  useEffect(() => {
    let was = []
    const open = () => {
      was = [...document.querySelectorAll('.shared details')].map((d) => [d, d.open])
      was.forEach(([d]) => (d.open = true))
    }
    const restore = () => was.forEach(([d, o]) => (d.open = o))
    window.addEventListener('beforeprint', open)
    window.addEventListener('afterprint', restore)
    return () => {
      window.removeEventListener('beforeprint', open)
      window.removeEventListener('afterprint', restore)
    }
  }, [])

  return (
    <div className="app shared">
      <header className="plain-header no-print">
        <Link to="/" className="logo logo--lg">
          <LogoMark size={28} />
          estimate
        </Link>
        <ThemeToggle />
      </header>
      <main className="page page--narrow shared__page">
        {!card ? (
          error ? (
            <p className="callout callout--goal" role="alert">
              {error}
            </p>
          ) : (
            <p className="muted">Loading the Skill Card…</p>
          )
        ) : (
          <>
            <Hero card={card} />

            {card.roles.length === 0 && <p className="muted">No technology assessed yet.</p>}
            {card.roles.map((r) => (
              <RoleSection key={r.role} role={r} />
            ))}

            <footer className="shared__foot small muted">
              Measured with <Link to="/">estimate</Link> · Skill Card generated on {date(card.generatedAt)}
            </footer>
          </>
        )}
      </main>
    </div>
  )
}

// Name, suggested role and the one-sentence summary as one block; the three profile facts as columns under it.
function Hero({ card }) {
  const p = card.profile
  const facts = [
    ['Strongest in', p?.strongest],
    ['Can help others with', p?.canHelpWith],
  ].filter(([, items]) => items?.length)
  return (
    <header className="shared__hero">
      <div className="shared__hero-top">
        <div className="shared__id">
          <h1 className="shared__name">{card.name}</h1>
          {p?.role && <p className="shared__archetype">{p.archetype}</p>}
        </div>
        <div className="share-actions no-print">
          <button type="button" className="btn btn--secondary btn--icon" onClick={() => saveCardJson(card)}
            aria-label="Download JSON" title="Download JSON">
            <BracesIcon />
          </button>
          <button type="button" className="btn btn--secondary btn--icon" onClick={() => window.print()}
            aria-label="Download PDF" title="Download PDF">
            <DownloadIcon />
          </button>
        </div>
      </div>
      {p?.summary && <p className="shared__summary">{p.summary}</p>}
      {facts.length > 0 && (
        <dl className="shared__facts">
          {facts.map(([k, items]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{items.join(', ')}</dd>
            </div>
          ))}
        </dl>
      )}
      <LevelScale />
    </header>
  )
}

// Four segments, Beginner to Senior; a "+" level fills half of the next segment.
function Meter({ level }) {
  const r = RING[level] ?? 0
  return (
    <span className="shared__meter" aria-hidden="true">
      {SCALE.map((name, i) => (
        <i key={name} style={{ '--fill': `${Math.max(0, Math.min(1, r - i)) * 100}%` }} />
      ))}
    </span>
  )
}

// Explains the meter once, so a reader outside the app can place every level; collapsed until asked for.
function LevelScale() {
  return (
    <details className="shared__scale">
      <summary>
        How levels work
        <span className="shared__chevron">
          <ChevronRightIcon size={14} />
        </span>
      </summary>
      <ol className="shared__scale-steps">
        {SCALE.map((name, i) => (
          <li key={name}>
            <Meter level={SCALE[i]} />
            {name}
          </li>
        ))}
      </ol>
      <span className="shared__scale-note">A “+” level is halfway to the next one.</span>
    </details>
  )
}

function RoleSection({ role }) {
  const axes = strongestAxes(role.chart) // assessed strongest first, then the role's key technologies not assessed yet
  const skills = [...role.skills].sort(byLevel)
  return (
    <section className="shared__role" aria-labelledby={`role-${role.role}`}>
      <div className="shared__role-head">
        <h2 className="h2" id={`role-${role.role}`}>
          {role.role}
        </h2>
        <span className="shared__count">
          {skills.length} {skills.length === 1 ? 'technology' : 'technologies'} assessed
        </span>
      </div>
      <div className="shared__role-body">
        <div className="shared__chart">
          <HexChart skills={axes} />
        </div>
        <ul className="shared__skills">
          {skills.map((s) => (
            <li key={s.technology} className="shared__skill">
              <details>
                <summary className="shared__skill-row">
                  <span className="shared__skill-logo">
                    <TechLogo name={s.technology} size={22} />
                  </span>
                  <span className="shared__skill-name">{s.technology}</span>
                  <span className="shared__skill-level">
                    <span className="shared__level">{s.level}</span>
                    <Meter level={s.level} />
                  </span>
                  <span className="shared__chevron">
                    <ChevronRightIcon size={16} />
                  </span>
                </summary>
                <div className="shared__skill-more">
                  <p className="shared__skill-meta">
                    <span>{s.source === 'RESUME' ? 'From a CV check' : `${s.drills} ${s.drills === 1 ? 'Drill' : 'Drills'}`}</span>
                    <span>{cap(s.confidence)} confidence</span>
                    <span>Last assessed {date(s.lastAssessed)}</span>
                  </p>
                  {(s.strength || s.gap) && (
                    <ul className="shared__notes">
                      {s.strength && (
                        <li>
                          <span className="shared__tag shared__tag--ok">Strength</span>
                          {s.strength}
                        </li>
                      )}
                      {s.gap && (
                        <li>
                          <span className="shared__tag shared__tag--gap">Gap</span>
                          {s.gap}
                        </li>
                      )}
                    </ul>
                  )}
                </div>
              </details>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
