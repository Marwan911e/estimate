import { useEffect, useState } from 'react'
import { useRouter } from '../router.jsx'
import { deleteAccount, getEvaluation, getSkillCard, startDrill } from '../api/client.js'
import { useAuth } from '../auth.jsx'
import HexChart from '../components/HexChart.jsx'
import TechLogo from '../components/TechLogo.jsx'

// Backend levels on the chart's four rings (Beginner .. Senior). "+" sits halfway to the next step.
const RING = { Beginner: 1, Junior: 2, 'Junior+': 2.5, 'Mid-level': 3, 'Mid-level+': 3.5, Senior: 4 }
const MAX_AXES = 8

const assessedIn = (role) => role.skills.filter((s) => s.level)
const strongest = (skills) => skills.reduce((best, s) => ((RING[s.level] ?? 0) > (RING[best?.level] ?? 0) ? s : best), null)
const date = (iso) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })

// Until the backend sends `roles` (needs a restart), fall back to the Goal role from the flat list.
const rolesOf = (card) => card.roles ?? [{ role: card.goal.role, skills: card.skills.filter((s) => s.inGoalRole) }]

// The first role shown: the Goal role if it has a level, else the role with the most levels.
function startRole(card) {
  const roles = rolesOf(card)
  const goal = roles.find((r) => r.role === card.goal.role) ?? roles[0]
  if (assessedIn(goal).length) return goal.role
  const most = roles.reduce((a, b) => (assessedIn(b).length > assessedIn(a).length ? b : a), goal)
  return most.role
}

// The Skill Card (PDR-003) describes the user: their level in each technology, one card per role.
// Chart and list are linked: selecting a technology in either shows its details.
// Grey = not assessed yet, not zero.
export default function SkillCard() {
  const { navigate } = useRouter()
  const [card, setCard] = useState(null)
  const [role, setRole] = useState(null)
  const [selected, setSelected] = useState(null)
  const [error, setError] = useState(null)
  const [starting, setStarting] = useState(null)

  useEffect(() => {
    getSkillCard()
      .then((c) => {
        if (!c.goal) return navigate('/goal')
        setCard(c)
        setRole(startRole(c))
      })
      .catch((e) => setError(e.message))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once
  }, [])

  const drill = async (technology) => {
    setStarting(technology)
    setError(null)
    try {
      await startDrill(technology)
      navigate('/drill')
    } catch (e) {
      setError(e.message)
      setStarting(null)
    }
  }

  if (!card) {
    return error ? (
      <p className="callout callout--goal" role="alert">
        {error}
      </p>
    ) : (
      <p className="muted">Loading your Skill Card…</p>
    )
  }

  const roles = rolesOf(card)
  const current = roles.find((r) => r.role === role) ?? roles[0]
  const skills = current.skills.slice(0, MAX_AXES) // ponytail: the chart shows 8 axes; the list shows all
  const assessed = assessedIn(current)
  const best = strongest(assessed)
  const empty = assessed.length === 0
  const active = current.skills.find((s) => s.technology === selected) ?? best ?? current.skills[0]
  const axes = skills.map((s) => ({ name: s.technology, short: s.technology, level: RING[s.level] ?? 0, label: s.level }))
  const total = current.skills.length

  const switchRole = (r) => {
    setRole(r)
    setSelected(null)
  }

  return (
    <div className="stack stack--lg sc">
      <header className="sc__header">
        <div className="stack stack--xs">
          <h1 className="h1">Skill Card</h1>
          <p className="sc__lede">
            {current.role} · {assessed.length} of {total} {total === 1 ? 'technology' : 'technologies'} assessed
            {best && (
              <>
                {' · Strongest: '}
                <strong>
                  {best.technology}, {best.level}
                </strong>
              </>
            )}
          </p>
        </div>
        {roles.length > 1 && (
          <div className="sc__roles" role="group" aria-label="Role">
            {roles.map((r) => {
              const n = assessedIn(r).length
              return (
                <button
                  key={r.role}
                  type="button"
                  className="sc__role"
                  aria-pressed={r.role === current.role}
                  onClick={() => switchRole(r.role)}
                >
                  {r.role}
                  {n > 0 && (
                    <span className="sc__role-count">
                      <span className="sc__sr">, </span>
                      {n}
                      <span className="sc__sr"> assessed</span>
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        )}
      </header>

      {error && (
        <p className="callout callout--goal" role="alert">
          {error}
        </p>
      )}

      <div className="sc__columns">
        <section className="sc__chart stack stack--sm" aria-label={`${current.role} chart`} key={current.role}>
          {axes.length >= 3 && (
            <HexChart
              skills={axes}
              empty={empty}
              selected={skills.indexOf(active)}
              onSelect={(i) => setSelected(skills[i].technology)}
            />
          )}
          {empty ? (
            <div className="sc__empty stack stack--sm">
              <p className="small">No {current.role} technology assessed yet. Each Drill fills in one side of the chart.</p>
              <div>
                <button type="button" className="btn btn--primary btn--sm" disabled={!!starting} onClick={() => drill(active.technology)}>
                  {starting === active.technology ? 'Preparing…' : `Start a ${current.role} Drill`}
                </button>
              </div>
            </div>
          ) : (
            <div className="legend">
              <span>
                <i className="sw-current" aria-hidden="true" />
                Level
              </span>
              <span>
                <i className="sw-empty" aria-hidden="true" />
                Not assessed yet (not zero)
              </span>
            </div>
          )}
        </section>

        <div className="sc__side stack">
          {active && <SkillDetail key={active.technology} skill={active} starting={starting} onDrill={drill} />}

          <ul className="sc__list" aria-label={`${current.role} technologies`}>
            {current.skills.map((s) => (
              <li key={s.technology}>
                <button
                  type="button"
                  className="sc__row"
                  aria-pressed={s === active}
                  onClick={() => setSelected(s.technology)}
                >
                  <TechLogo name={s.technology} size={20} />
                  <span className="sc__name">{s.technology}</span>
                  <LevelBar level={s.level} />
                  <span className={`sc__level${s.level ? '' : ' sc__muted'}`}>{s.level ?? 'Not assessed'}</span>
                </button>
              </li>
            ))}
          </ul>

          {card.suggestion && (
            <section className="sc__next stack stack--xs">
              <h2 className="mono sc__kicker">Next Drill</h2>
              <div className="sc__next-row">
                <TechLogo name={card.suggestion} size={20} />
                <div className="sc__next-text">
                  <strong>{card.suggestion}</strong>
                  <span className="small">
                    Suggested for your {card.goal.level} {card.goal.role} Goal
                  </span>
                </div>
                <button type="button" className="btn btn--secondary btn--sm" disabled={!!starting} onClick={() => drill(card.suggestion)}>
                  {starting === card.suggestion ? 'Preparing…' : 'Start Drill'}
                </button>
              </div>
            </section>
          )}
        </div>
      </div>

      <DeleteAccount />
    </div>
  )
}

function LevelBar({ level }) {
  const on = Math.floor(RING[level] ?? 0)
  return (
    <span className="sc__bar" aria-hidden="true">
      {[1, 2, 3, 4].map((i) => (
        <i key={i} className={i <= on ? 'is-on' : undefined} />
      ))}
    </span>
  )
}

// The selected technology: level, confidence, Drills, last assessed, and the latest Drill's top strength and gap.
function SkillDetail({ skill: s, starting, onDrill }) {
  const [finding, setFinding] = useState(null)

  useEffect(() => {
    if (!s.lastSessionId) return
    let live = true
    getEvaluation(s.lastSessionId)
      .then((v) => live && v.result && setFinding({ strength: v.result.strengths?.[0]?.text, gap: v.result.gaps?.[0]?.text }))
      .catch(() => {})
    return () => {
      live = false
    }
  }, [s.lastSessionId])

  return (
    <section className="sc__detail stack stack--sm" aria-live="polite" aria-label={`${s.technology} details`}>
      <div className="sc__detail-head">
        <TechLogo name={s.technology} size={28} />
        <div>
          <h2 className="h3">{s.technology}</h2>
          <p className={`sc__detail-level${s.level ? '' : ' sc__muted'}`}>{s.level ?? 'Not assessed'}</p>
        </div>
      </div>
      {s.level ? (
        <dl className="sc__facts">
          <div>
            <dt>Confidence</dt>
            <dd>{s.confidence ?? '–'}</dd>
          </div>
          <div>
            <dt>Drills</dt>
            <dd>{s.source === 'RESUME' ? 'CV check' : s.drills}</dd>
          </div>
          <div>
            <dt>Last assessed</dt>
            <dd>{s.lastDrill ? date(s.lastDrill) : '–'}</dd>
          </div>
        </dl>
      ) : (
        <p className="small">Take a Drill to see your level.</p>
      )}
      {finding?.strength && (
        <p className="small sc__finding">
          <span className="sc__tag sc__tag--ok">Strength</span> {finding.strength}
        </p>
      )}
      {finding?.gap && (
        <p className="small sc__finding">
          <span className="sc__tag sc__tag--gap">Gap</span> {finding.gap}
        </p>
      )}
      <div>
        <button type="button" className="btn btn--primary btn--sm" disabled={!!starting} onClick={() => onDrill(s.technology)}>
          {starting === s.technology ? 'Preparing…' : s.level ? 'Drill again' : 'Start Drill'}
        </button>
      </div>
    </section>
  )
}

// Deleting the account removes the user and every Drill, answer and result (TDR-002). The password is
// asked again, so nobody can erase an account from an open browser by accident.
function DeleteAccount() {
  const { setAccount } = useAuth()
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  const remove = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await deleteAccount(password)
      setAccount(null)
      window.location.hash = '/'
    } catch (e) {
      setError(e.message)
      setBusy(false)
    }
  }

  return (
    <details className="sc__danger stack stack--sm">
      <summary className="small">Delete my account</summary>
      <form className="stack stack--sm" onSubmit={remove}>
        <p className="small">This permanently deletes your account, all your Drills, answers and results. You cannot undo this.</p>
        <label className="field">
          <span className="label">Password</span>
          <input className="input" type="password" autoComplete="current-password" value={password}
            onChange={(e) => setPassword(e.target.value)} required />
        </label>
        {error && <p className="callout callout--goal" role="alert">{error}</p>}
        <div>
          <button type="submit" className="btn btn--secondary btn--sm" disabled={busy || !password}>
            {busy ? 'Deleting…' : 'Delete everything'}
          </button>
        </div>
      </form>
    </details>
  )
}
