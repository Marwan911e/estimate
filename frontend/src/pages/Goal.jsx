import { useEffect, useMemo, useState } from 'react'
import { useRouter } from '../router.jsx'
import { useAuth } from '../auth.jsx'
import { getSkillCard, getTopics, setGoal, startDrill } from '../api/client.js'
import { GoalHexIcon } from '../components/Icons.jsx'

const ROLES = [
  { name: 'Frontend', desc: 'UI, frameworks, state, testing' },
  { name: 'Backend', desc: 'APIs, databases, security' },
  { name: 'DevOps', desc: 'Containers, CI/CD, cloud' },
]
const GOAL_LEVELS = ['Junior', 'Mid-level', 'Senior']
const QUESTION_COUNTS = [8, 10, 12]
const MINUTES_PER_QUESTION = 2
const keyOf = (text) => text.trim().replace(/\s+/g, ' ').toLowerCase()

// PDR-003: set the Goal (role + level), then start a Drill on ONE technology.
// Suggestions come from the Goal; the user can always pick another technology.
export default function Goal() {
  const { navigate } = useRouter()
  const { account, setAccount } = useAuth()
  const [role, setRole] = useState(account?.goal?.role ?? 'Frontend')
  const [level, setLevel] = useState(account?.goal?.level ?? 'Mid-level')
  const [areas, setAreas] = useState([])
  const [suggestion, setSuggestion] = useState(null)
  const [technology, setTechnology] = useState(null)
  const [other, setOther] = useState('')
  const [questionCount, setQuestionCount] = useState(QUESTION_COUNTS[0])
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    getTopics().then(setAreas).catch((e) => setError(e.message))
    if (account?.goal) {
      getSkillCard()
        .then((card) => setSuggestion(card.suggestion))
        .catch(() => {})
    }
  }, [account?.goal])

  const allTopics = useMemo(() => areas.flatMap((a) => a.topics), [areas])
  const roleTopics = useMemo(
    () => (areas.find((a) => a.area === role)?.topics ?? []).filter((t) => t.featured).map((t) => t.name),
    [areas, role],
  )
  const lookup = useMemo(() => {
    const map = new Map()
    for (const t of allTopics) for (const n of [t.name, ...t.aliases]) map.set(keyOf(n), t.name)
    return map
  }, [allTopics])

  const chosen = technology ?? (role === account?.goal?.role ? suggestion : null) ?? roleTopics[0] ?? null

  const pickOther = (e) => {
    e.preventDefault()
    const name = lookup.get(keyOf(other))
    if (!name) {
      setError(`“${other.trim()}” is not a technology we can assess. Pick one from the list.`)
      return
    }
    setTechnology(name)
    setOther('')
    setError(null)
  }

  const start = async () => {
    setBusy(true)
    setError(null)
    try {
      if (account.goal?.role !== role || account.goal?.level !== level) {
        setAccount(await setGoal({ role, level }))
      }
      await startDrill(chosen, questionCount)
      navigate('/drill')
    } catch (e) {
      setError(e.message)
      setBusy(false)
    }
  }

  return (
    <div className="row">
      <div className="col-main stack stack--lg">
        <div className="stack stack--xs">
          <p className="kicker">New Drill</p>
          <h1 className="h1">{account?.goal ? 'Your Goal and next Drill' : 'Set your Goal'}</h1>
          <p className="lead">
            Pick the role and level you are aiming for. Every Drill result is compared with this Goal, so you see how far
            you are and what to learn next.
          </p>
        </div>

        <section className="stack stack--sm" aria-labelledby="g-role">
          <h2 id="g-role" className="label">
            1. Role
          </h2>
          <div className="choice-grid">
            {ROLES.map((r) => (
              <button
                key={r.name}
                type="button"
                className="choice-card"
                aria-pressed={r.name === role}
                onClick={() => {
                  setRole(r.name)
                  setTechnology(null)
                }}
              >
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
          <div className="segmented" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
            {GOAL_LEVELS.map((l) => (
              <button key={l} type="button" aria-pressed={l === level} onClick={() => setLevel(l)}>
                {l}
              </button>
            ))}
          </div>
          <p className="small">Until there is a detailed rubric, this level counts for every {role} technology.</p>
        </section>

        <section className="stack stack--sm" aria-labelledby="g-tech">
          <h2 id="g-tech" className="label">
            3. Technology for this Drill
          </h2>
          <div className="cluster" style={{ gap: 10 }}>
            {roleTopics.map((t) => (
              <button key={t} type="button" className="chip" aria-pressed={t === chosen} onClick={() => setTechnology(t)}>
                {t === chosen ? '✓ ' : ''}
                {t}
                {t === suggestion && role === account?.goal?.role ? ' · suggested' : ''}
              </button>
            ))}
            {chosen && !roleTopics.includes(chosen) && (
              <button type="button" className="chip" aria-pressed="true">
                ✓ {chosen}
              </button>
            )}
          </div>
          <form className="cluster" style={{ gap: 8, flexWrap: 'nowrap' }} onSubmit={pickOther}>
            <input
              className="input"
              list="tech-catalog"
              placeholder="Another technology, e.g. Kafka"
              maxLength={40}
              value={other}
              onChange={(e) => setOther(e.target.value)}
              aria-label="Another technology"
            />
            <datalist id="tech-catalog">
              {allTopics.map((t) => (
                <option key={t.name} value={t.name} />
              ))}
            </datalist>
            <button type="submit" className="btn btn--secondary" disabled={!other.trim()}>
              Use
            </button>
          </form>
          <p className="small">A Drill is always one technology. Do another Drill for the next one.</p>
        </section>

        <section className="stack stack--sm" aria-labelledby="g-count">
          <h2 id="g-count" className="label">
            4. Number of questions
          </h2>
          <div className="segmented" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
            {QUESTION_COUNTS.map((n) => (
              <button key={n} type="button" aria-pressed={n === questionCount} onClick={() => setQuestionCount(n)}>
                {n}
              </button>
            ))}
          </div>
        </section>
      </div>

      <aside className="card col-side">
        <h2 className="h2">Your Goal</h2>
        <div className="goal-badge">
          <GoalHexIcon />
          {level} {role}
        </div>
        <dl className="facts">
          <dt>Drill</dt>
          <dd>{chosen ?? '—'}</dd>
          <dt>Length</dt>
          <dd>
            {questionCount} questions · about {questionCount * MINUTES_PER_QUESTION} min
          </dd>
          <dt>Answers</dt>
          <dd>Written; every question says how detailed. Pass any time.</dd>
        </dl>
        {error && (
          <p className="callout callout--goal" role="alert">
            {error}
          </p>
        )}
        <button type="button" className="btn btn--primary btn--block" disabled={!chosen || busy} onClick={start} style={{ height: 50, fontSize: 16 }}>
          {busy ? 'Preparing the first question…' : chosen ? `Start Drill: ${chosen}` : 'Pick a technology'}
        </button>
      </aside>
    </div>
  )
}
