import { useEffect, useMemo, useState } from 'react'
import { Link, useRouter } from '../router.jsx'
import { useAuth } from '../auth.jsx'
import { getSkillCard, getTopics, setGoal, startDrill } from '../api/client.js'
import TechLogo from '../components/TechLogo.jsx'

const ROLES = [
  { name: 'Frontend', desc: 'UI, frameworks, testing' },
  { name: 'Backend', desc: 'APIs, databases, security' },
  { name: 'DevOps', desc: 'Containers, CI/CD, cloud' },
]
const LEVELS = [
  { name: 'Junior', desc: 'Up to 2 years of work' },
  { name: 'Mid-level', desc: 'Works alone on most tasks' },
  { name: 'Senior', desc: 'Leads design and reviews' },
]
// One Drill per technology: 10 questions, about 15 min.
export const QUESTIONS_PER_DRILL = 10
export const MINUTES_PER_DRILL = 15
export const QUEUE_KEY = 'estimate:drill-queue'
const keyOf = (text) => text.trim().replace(/\s+/g, ' ').toLowerCase()

// New Drill (PDR-003): role, then level, then one or more technologies. Each step opens after the one before.
// The backend drills one technology per session, so the others wait in sessionStorage; Result starts the next.
export default function Goal() {
  const { navigate } = useRouter()
  const { account, setAccount } = useAuth()
  const [role, setRole] = useState(account?.goal?.role ?? null)
  const [level, setLevel] = useState(account?.goal?.level ?? null)
  const [step, setStep] = useState(account?.goal ? 3 : 1)
  const [techs, setTechs] = useState([])
  const [areas, setAreas] = useState([])
  const [suggestion, setSuggestion] = useState(null)
  const [search, setSearch] = useState('')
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
  const popular = useMemo(
    () => (areas.find((a) => a.area === role)?.topics ?? []).filter((t) => t.featured).map((t) => t.name),
    [areas, role],
  )
  const lookup = useMemo(() => {
    const map = new Map()
    for (const t of allTopics) for (const n of [t.name, ...t.aliases]) map.set(keyOf(n), t.name)
    return map
  }, [allTopics])

  const suggested = suggestion && role === account?.goal?.role && !popular.includes(suggestion) ? [suggestion] : []
  const extra = techs.filter((t) => !popular.includes(t) && !suggested.includes(t))

  const toggle = (name) => setTechs((list) => (list.includes(name) ? list.filter((t) => t !== name) : [...list, name]))

  const add = (e) => {
    e.preventDefault()
    const name = lookup.get(keyOf(search))
    if (!name) {
      setError(`“${search.trim()}” is not a technology we can assess. Choose one from the list.`)
      return
    }
    if (!techs.includes(name)) setTechs([...techs, name])
    setSearch('')
    setError(null)
  }

  const pickRole = (name) => {
    if (name !== role) setTechs([])
    setRole(name)
  }

  const start = async () => {
    setBusy(true)
    setError(null)
    try {
      if (account.goal?.role !== role || account.goal?.level !== level) {
        setAccount(await setGoal({ role, level }))
      }
      await startDrill(techs[0], QUESTIONS_PER_DRILL)
      try {
        sessionStorage.setItem(QUEUE_KEY, JSON.stringify(techs.slice(1)))
      } catch {
        // no storage: the other technologies are simply not queued
      }
      navigate('/drill')
    } catch (e) {
      setError(e.message)
      setBusy(false)
    }
  }

  const minutes = techs.length * MINUTES_PER_DRILL

  return (
    <div className="ndr">
      <Link to="/home" className="ndr__back">
        <ArrowLeft /> Home
      </Link>
      <div className="stack stack--xs">
        <h1 className="h1">New Drill</h1>
        <p className="muted">Choose your Goal and the technologies to test.</p>
      </div>

      <ol className="ndr__steps">
        <Step n={1} step={step} title="What role are you aiming for?" label="Role" value={role} onEdit={() => setStep(1)}>
          <div className="ndr__grid">
            {ROLES.map((r) => (
              <Option key={r.name} item={r} pressed={r.name === role} onClick={() => pickRole(r.name)} />
            ))}
          </div>
        </Step>
        <Step n={2} step={step} title="What level are you aiming for?" label="Level" value={level} onEdit={() => setStep(2)}>
          <div className="ndr__grid">
            {LEVELS.map((l) => (
              <Option key={l.name} item={l} pressed={l.name === level} onClick={() => setLevel(l.name)} />
            ))}
          </div>
        </Step>
        <Step n={3} step={step} title="Which technologies?" label="Technology">
          <form className="ndr__search" onSubmit={add}>
            <SearchIcon />
            <input
              className="ndr__search-input"
              list="tech-catalog"
              placeholder="Search technologies"
              maxLength={40}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search technologies"
            />
            <datalist id="tech-catalog">
              {allTopics.map((t) => (
                <option key={t.name} value={t.name} />
              ))}
            </datalist>
            <button type="submit" className="btn btn--secondary btn--sm" disabled={!search.trim()}>
              Add
            </button>
          </form>
          {suggested.length + extra.length > 0 && (
            <>
              <p className="small">{extra.length ? 'Your choices' : 'Suggested for you'}</p>
              <TechRow names={[...suggested, ...extra]} techs={techs} onToggle={toggle} />
            </>
          )}
          <p className="small">Popular for {role}</p>
          <TechRow names={popular} techs={techs} onToggle={toggle} />
          <p className="small ndr__note">
            <InfoIcon /> Each technology adds about {MINUTES_PER_DRILL} min of questions.
          </p>
        </Step>
      </ol>

      {error && (
        <p className="callout callout--goal" role="alert">
          {error}
        </p>
      )}

      <footer className="ndr__footer">
        {step < 3 ? (
          <>
            <span className="mono small">Step {step} of 3</span>
            <button
              type="button"
              className="btn btn--primary btn--sm"
              disabled={step === 1 ? !role : !level}
              onClick={() => setStep(step + 1)}
            >
              Continue <ArrowRight />
            </button>
          </>
        ) : (
          <>
            <div className="ndr__summary" aria-live="polite">
              {techs.length ? (
                <>
                  <span className="ndr__summary-main">
                    <span className="cluster" style={{ gap: 4 }}>
                      {techs.map((t) => (
                        <TechLogo key={t} name={t} size={18} />
                      ))}
                    </span>
                    {techs.length} {techs.length === 1 ? 'technology' : 'technologies'} · {level} {role}
                  </span>
                  <span className="small">
                    About {minutes} min, about {techs.length * QUESTIONS_PER_DRILL} questions. You can pause at any time.
                  </span>
                </>
              ) : (
                <span className="small">Choose at least one technology.</span>
              )}
            </div>
            <button type="button" className="btn btn--primary btn--sm" disabled={!techs.length || busy} onClick={start}>
              {busy ? 'Preparing…' : 'Start Drill'} <ArrowRight />
            </button>
          </>
        )}
      </footer>
    </div>
  )
}

// Done steps collapse to a row with Edit; later steps stay locked until the one before is answered.
function Step({ n, step, title, label, value, onEdit, children }) {
  if (n < step) {
    return (
      <li className="ndr__row">
        <span className="ndr__badge is-done" aria-hidden="true">
          <CheckIcon />
        </span>
        <span className="small">{label}</span>
        <strong className="ndr__value">{value}</strong>
        <button type="button" className="ndr__edit" onClick={onEdit} aria-label={`Edit ${label.toLowerCase()}`}>
          Edit
        </button>
      </li>
    )
  }
  if (n > step) {
    return (
      <li className="ndr__row is-locked">
        <span className="ndr__badge mono" aria-hidden="true">
          {n}
        </span>
        <span>{label}</span>
      </li>
    )
  }
  return (
    <li className="ndr__active">
      <h2 className="ndr__head h3">
        <span className="ndr__badge is-active mono" aria-hidden="true">
          {n}
        </span>
        {title}
      </h2>
      <div className="ndr__body">{children}</div>
    </li>
  )
}

function Option({ item, pressed, onClick }) {
  return (
    <button type="button" className="ndr__option" aria-pressed={pressed} onClick={onClick}>
      <span className="ndr__option-title">{item.name}</span>
      <span className="small">{item.desc}</span>
    </button>
  )
}

function TechRow({ names, techs, onToggle }) {
  return (
    <div className="ndr__techs">
      {names.map((t) => {
        const on = techs.includes(t)
        return (
          <button key={t} type="button" className="ndr__tech" aria-pressed={on} onClick={() => onToggle(t)}>
            <TechLogo name={t} size={16} />
            {t}
            {on && <CheckIcon />}
          </button>
        )
      })}
    </div>
  )
}

const svg = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }
const ArrowLeft = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" {...svg}>
    <path d="M19 12H5M12 19l-7-7 7-7" />
  </svg>
)
const ArrowRight = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" {...svg}>
    <path d="M5 12h14M12 5l7 7-7 7" />
  </svg>
)
const CheckIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" {...svg}>
    <path d="M20 6 9 17l-5-5" />
  </svg>
)
const SearchIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" {...svg}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </svg>
)
const InfoIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" {...svg}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 16v-4M12 8h.01" />
  </svg>
)
