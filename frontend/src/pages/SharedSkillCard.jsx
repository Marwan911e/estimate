import { useEffect, useState } from 'react'
import { Link, useRouter } from '../router.jsx'
import { getSharedCard, saveCardJson } from '../api/client.js'
import { ThemeToggle } from '../components/Layout.jsx'
import { LogoMark } from '../components/Icons.jsx'
import HexChart from '../components/HexChart.jsx'
import TechLogo from '../components/TechLogo.jsx'
import ProfileSummary from '../components/ProfileSummary.jsx'

const RING = { Beginner: 1, Junior: 2, 'Junior+': 2.5, 'Mid-level': 3, 'Mid-level+': 3.5, Senior: 4 }
const MAX_AXES = 8
const clip = (t) => (t.length > 18 ? `${t.slice(0, 17).trimEnd()}…` : t)
const cap = (w) => (w ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : '–')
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
            <header className="shared__head">
              <div className="stack stack--xs">
                <h1 className="h1">{card.name}</h1>
                <p className="sc__lede">Skill Card · generated {date(card.generatedAt)}</p>
              </div>
              <div className="share-actions no-print">
                <button type="button" className="btn btn--secondary btn--sm" onClick={() => saveCardJson(card)}>
                  Download JSON
                </button>
                <button type="button" className="btn btn--secondary btn--sm" onClick={() => window.print()}>
                  Download PDF
                </button>
              </div>
            </header>

            <ProfileSummary profile={card.profile} />

            {card.roles.length === 0 && <p className="muted">No technology assessed yet.</p>}
            {card.roles.map((r) => (
              <RoleSection key={r.role} role={r} />
            ))}

            <footer className="shared__foot small muted">
              Measured with <Link to="/">estimate</Link>
            </footer>
          </>
        )}
      </main>
    </div>
  )
}

function RoleSection({ role }) {
  const axes = role.chart.slice(0, MAX_AXES).map((s) => ({ name: s.technology, short: clip(s.technology), level: RING[s.level] ?? 0, label: s.level }))
  return (
    <section className="shared__role" aria-labelledby={`role-${role.role}`}>
      <h2 className="h2" id={`role-${role.role}`}>
        {role.role}
      </h2>
      <div className="shared__role-body">
        {axes.length >= 3 && (
          <div className="shared__chart">
            <HexChart skills={axes} />
          </div>
        )}
        <table className="shared__table">
          <thead>
            <tr>
              <th scope="col">Technology</th>
              <th scope="col">Level</th>
              <th scope="col">Confidence</th>
              <th scope="col">Last assessed</th>
            </tr>
          </thead>
          <tbody>
            {role.skills.map((s) => (
              <tr key={s.technology}>
                <th scope="row">
                  <span className="shared__tech">
                    <TechLogo name={s.technology} size={18} />
                    <span>
                      {s.technology}
                      <span className="shared__drills">
                        {s.source === 'RESUME' ? 'CV check' : `${s.drills} ${s.drills === 1 ? 'Drill' : 'Drills'}`}
                      </span>
                    </span>
                  </span>
                  {(s.strength || s.gap) && (
                    <span className="shared__notes">
                      {s.strength && <span>Strength: {s.strength}</span>}
                      {s.gap && <span>Gap: {s.gap}</span>}
                    </span>
                  )}
                </th>
                <td data-label="Level">{s.level}</td>
                <td data-label="Confidence">{cap(s.confidence)}</td>
                <td data-label="Last assessed">{date(s.lastAssessed)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
