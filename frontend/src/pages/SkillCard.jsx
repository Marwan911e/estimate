import { useEffect, useState } from 'react'
import { Link, useRouter } from '../router.jsx'
import { deleteAccount, getSkillCard, startDrill } from '../api/client.js'
import { useAuth } from '../auth.jsx'
import { GoalHexIcon } from '../components/Icons.jsx'
import LevelScale from '../components/LevelScale.jsx'

const STATUS = {
  NOT_ASSESSED: { label: 'Not assessed yet', className: 'pill pill--dashed' },
  BELOW_GOAL: { label: 'Below Goal', className: 'pill pill--goal' },
  AT_GOAL: { label: 'At Goal', className: 'pill pill--ok' },
}

// The Skill Card (PDR-003): the Goal as an outline, the level reached in each technology,
// and a suggested next Drill. Grey = not assessed yet, not zero.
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

  return (
    <div className="stack stack--lg">
      <div className="spread">
        <div className="stack stack--xs">
          <h1 className="h1">Your Skill Card</h1>
          <p className="muted">
            {assessed} of {card.skills.length} technologies assessed · Goal:{' '}
            <strong className="goal-text">
              {card.goal.level} {card.goal.role}
            </strong>
          </p>
        </div>
        <Link to="/goal" className="btn btn--secondary btn--sm">
          Change Goal
        </Link>
      </div>

      {card.suggestion && (
        <section className="card card--row spread">
          <div className="stack stack--xs">
            <p className="kicker kicker--caps">Suggested next Drill</p>
            <h2 className="h2">{card.suggestion}</h2>
            <p className="small">A suggestion from your Goal. You can pick any technology on the Drill page.</p>
          </div>
          <button type="button" className="btn btn--primary" disabled={!!starting} onClick={() => drill(card.suggestion)}>
            {starting === card.suggestion ? 'Preparing…' : `Start Drill: ${card.suggestion}`}
          </button>
        </section>
      )}

      {error && (
        <p className="callout callout--goal" role="alert">
          {error}
        </p>
      )}

      <section className="stack">
        {card.skills.map((s) => (
          <div key={s.technology} className="card card--tight stack stack--sm">
            <div className="spread">
              <h3 className="h3">
                {s.technology} {!s.inGoalRole && <span className="small">(outside your Goal role)</span>}
              </h3>
              <span className={STATUS[s.status].className}>{STATUS[s.status].label}</span>
            </div>
            {s.level ? (
              <>
                <LevelScale level={s.level} goal={s.goalLevel} />
                <p className="small">
                  {s.level} · confidence {s.confidence} ·{' '}
                  {s.source === 'RESUME' ? 'from your Resume Report (take a Drill to confirm)' : `${s.drills} Drill${s.drills === 1 ? '' : 's'}`}
                </p>
              </>
            ) : (
              <p className="small">
                <GoalHexIcon /> Goal: {s.goalLevel}. Do a Drill to see where you are.
              </p>
            )}
            <div>
              <button type="button" className="btn btn--secondary btn--sm" disabled={!!starting} onClick={() => drill(s.technology)}>
                {starting === s.technology ? 'Preparing…' : s.level ? 'Drill again' : 'Start Drill'}
              </button>
            </div>
          </div>
        ))}
      </section>

      <DeleteAccount />
    </div>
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
    <details className="card stack stack--sm">
      <summary className="small">Delete my account</summary>
      <form className="stack stack--sm" onSubmit={remove}>
        <p className="small">This permanently deletes your account, all your Drills, answers and results. It cannot be undone.</p>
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
