import { useEffect, useState } from 'react'
import { Link, useRouter } from '../router.jsx'
import { deleteAccount, getSkillCard, startDrill } from '../api/client.js'
import { useAuth } from '../auth.jsx'
import HexChart, { HexLegend } from '../components/HexChart.jsx'
import LevelScale from '../components/LevelScale.jsx'
import TechLogo from '../components/TechLogo.jsx'

// Backend levels on the chart's four rings (Beginner .. Senior). "+" sits halfway to the next step.
const RING = { Beginner: 1, Junior: 2, 'Junior+': 2.5, 'Mid-level': 3, 'Mid-level+': 3.5, Senior: 4 }
const MAX_AXES = 8

const STATUS = {
  NOT_ASSESSED: { label: 'Not assessed', tone: 'muted' },
  BELOW_GOAL: { label: 'Below Goal', tone: 'goal' },
  AT_GOAL: { label: 'At Goal', tone: 'ok' },
}

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`

// The Skill Card (PDR-003): the Goal as an outline, the level reached in each technology,
// and a suggested next Drill. Overview first; each technology opens for details.
// Grey = not assessed yet, not zero.
export default function SkillCard() {
  const { navigate } = useRouter()
  const [card, setCard] = useState(null)
  const [error, setError] = useState(null)
  const [starting, setStarting] = useState(null)

  useEffect(() => {
    getSkillCard()
      .then((c) => (c.goal ? setCard(c) : navigate('/goal')))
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

  const assessed = card.skills.filter((s) => s.status !== 'NOT_ASSESSED').length
  const atGoal = card.skills.filter((s) => s.status === 'AT_GOAL').length
  // ponytail: the chart shows the first 8 technologies (Goal role first); the list below shows all.
  const axes = card.skills.slice(0, MAX_AXES).map((s) => ({
    name: s.technology,
    short: s.technology,
    level: RING[s.level] ?? 0,
    label: s.level,
  }))
  const suggested = card.skills.find((s) => s.technology === card.suggestion)

  return (
    <div className="stack stack--lg sc">
      <header className="sc__header">
        <div className="stack stack--xs">
          <h1 className="h1">Skill Card</h1>
          <p className="sc__goal">
            <span className="sc__dot" aria-hidden="true" />
            Goal: {card.goal.level} {card.goal.role} · {assessed} of {card.skills.length} assessed
            {assessed > 0 && ` · ${atGoal} at Goal`}
          </p>
        </div>
        <Link to="/goal" className="btn btn--secondary btn--sm">
          Start a Drill
        </Link>
      </header>

      {error && (
        <p className="callout callout--goal" role="alert">
          {error}
        </p>
      )}

      <div className="sc__columns">
        {axes.length >= 3 && (
          <section className="sc__chart stack stack--sm" aria-label="Chart">
            <HexChart skills={axes} goalLevel={RING[card.goal.level]} goalLabel={card.goal.level} />
            <HexLegend />
          </section>
        )}

        <div className="sc__side">
          <section aria-label="Technologies">
            {card.skills.map((s) => (
              <SkillRow key={s.technology} skill={s} starting={starting} onDrill={drill} />
            ))}
          </section>

          {card.suggestion && (
            <section className="sc__next stack stack--sm">
              <h2 className="mono sc__kicker">Next Drill</h2>
              <div className="sc__next-row">
                <TechLogo name={card.suggestion} size={20} />
                <div className="sc__next-text">
                  <strong>{card.suggestion}</strong>
                  <span className="small">
                    {suggested?.level ? `${suggested.level}, Goal ${suggested.goalLevel}` : 'Not assessed yet'}
                  </span>
                </div>
                <button type="button" className="btn btn--primary btn--sm" disabled={!!starting} onClick={() => drill(card.suggestion)}>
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

// One technology: a compact row (logo, level bar, status) that opens to the level scale and a Drill button.
function SkillRow({ skill: s, starting, onDrill }) {
  const status = STATUS[s.status]
  const level = Math.floor(RING[s.level] ?? 0)
  const goal = RING[s.goalLevel]
  const source = s.source === 'RESUME' ? 'From your Resume Report. Take a Drill to confirm.' : plural(s.drills, 'Drill')

  return (
    <details className="sc__row">
      <summary className="sc__summary">
        <span className="sc__chevron" aria-hidden="true" />
        <TechLogo name={s.technology} size={18} />
        <span className="sc__name">
          {s.technology}
          {!s.inGoalRole && <span className="sc__sr"> (outside your Goal role)</span>}
        </span>
        <span className="sc__bar" aria-hidden="true">
          {[1, 2, 3, 4].map((i) => (
            <i key={i} className={i <= level ? 'is-on' : i === goal ? 'is-goal' : undefined} />
          ))}
        </span>
        <span className={`sc__status sc__status--${status.tone}`}>{status.label}</span>
      </summary>
      <div className="sc__detail stack stack--sm">
        {s.level ? (
          <>
            <LevelScale level={s.level} goal={s.goalLevel} />
            <p className="small">
              <span className="mono">{s.level}</span> · {s.confidence} confidence · {source}
            </p>
          </>
        ) : (
          <p className="small">Goal: {s.goalLevel}. Take a Drill to see your level.</p>
        )}
        {!s.inGoalRole && <p className="small">Outside your Goal role.</p>}
        <div>
          <button type="button" className="btn btn--secondary btn--sm" disabled={!!starting} onClick={() => onDrill(s.technology)}>
            {starting === s.technology ? 'Preparing…' : s.level ? 'Drill again' : 'Start Drill'}
          </button>
        </div>
      </div>
    </details>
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
