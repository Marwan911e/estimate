import { Fragment, useEffect, useMemo, useState } from 'react'
import { PICK_KEY } from '../components/LogoSphere.jsx'
import { Link, useRouter } from '../router.jsx'
import { useAuth } from '../auth.jsx'
import { checkTechnology, getSkillCard, getTopics, setGoal, startDrill } from '../api/client.js'
import TechLogo from '../components/TechLogo.jsx'
import { starterSet } from '../constants/starterSets.js'
import { clearPicks, loadPicks } from '../drillPicks.js'
import { mayReplaceOpenDrill } from '../openDrill.js'

// Small stroke icons for the option cards (24px grid, currentColor).
const Glyph = ({ children }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
)
// Level icon: signal bars, one more filled bar per level.
const Bars = ({ n }) => (
  <Glyph>
    {[0, 1, 2].map((i) => (
      <rect key={i} x={4 + i * 6} y={16 - i * 5} width="4" height={4 + i * 5} rx="1" fill={i < n ? 'currentColor' : 'none'} opacity={i < n ? 1 : 0.45} />
    ))}
  </Glyph>
)
const ROLES = [
  { name: 'Frontend', desc: 'UI, frameworks, testing', icon: <Glyph><rect x="3" y="4" width="18" height="15" rx="2" /><path d="M3 9h18M9 9v10" /></Glyph> },
  { name: 'Backend', desc: 'APIs, databases, security', icon: <Glyph><ellipse cx="12" cy="5.5" rx="8" ry="2.5" /><path d="M4 5.5v6c0 1.4 3.6 2.5 8 2.5s8-1.1 8-2.5v-6M4 11.5v6c0 1.4 3.6 2.5 8 2.5s8-1.1 8-2.5v-6" /></Glyph> },
  { name: 'DevOps', desc: 'Containers, CI/CD, cloud', icon: <Glyph><path d="M12 12c-2-2.7-4-4-6-4a4 4 0 0 0 0 8c2 0 4-1.3 6-4Zm0 0c2 2.7 4 4 6 4a4 4 0 0 0 0-8c-2 0-4 1.3-6 4Z" /></Glyph> },
  { name: 'Product', desc: 'Roadmaps, research, delivery', icon: <Glyph><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M8 7v8M12 7v4M16 7v10" /></Glyph> },
]
const LEVELS = [
  { name: 'Junior', desc: 'Up to 2 years of work', icon: <Bars n={1} /> },
  { name: 'Mid-level', desc: 'Works alone on most tasks', icon: <Bars n={2} /> },
  { name: 'Senior', desc: 'Leads design and reviews', icon: <Bars n={3} /> },
]
const AI_AREA = 'AI'
// One Drill per technology: 10 questions, about 15 min.
export const QUESTIONS_PER_DRILL = 10
export const MINUTES_PER_DRILL = 15
export const QUEUE_KEY = 'estimate:drill-queue'
const GUESS_DELAY_MS = 500 // pause after typing before the model guesses an unlisted name
const keyOf = (text) => text.trim().replace(/\s+/g, ' ').toLowerCase()
// A technology we do not list: same rule as the server (2 to 40 characters, a letter, letters, digits, spaces and . + # - /).
const CUSTOM_NAME = /^(?=.*\p{L})[\p{L}\p{N} .+#/-]{2,40}$/u

// New Drill (PDR-003): role, then level, then one or more technologies. Each step opens after the one before.
// The backend drills one technology per session, so the others wait in sessionStorage; Result starts the next.
export default function Goal() {
  const { navigate } = useRouter()
  const { account, setAccount } = useAuth()
  const [role, setRole] = useState(account?.goal?.role ?? null)
  const [level, setLevel] = useState(account?.goal?.level ?? null)
  const [step, setStep] = useState(account?.goal ? 3 : 1)
  // Technologies from the GitHub analysis, and one picked on the landing sphere, start selected.
  const [picks] = useState(() => {
    let sphere = null
    try {
      sphere = sessionStorage.getItem(PICK_KEY)
    } catch {
      // storage blocked: nothing picked on the sphere
    }
    return loadPicks(sphere)
  })
  const [techs, setTechs] = useState(picks)
  useEffect(() => {
    clearPicks()
    try {
      sessionStorage.removeItem(PICK_KEY)
    } catch {
      // storage blocked
    }
  }, [])
  const [areas, setAreas] = useState([])
  const [suggestion, setSuggestion] = useState(null)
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

  const allTopics = useMemo(() => areas.flatMap((a) => a.topics.map((t) => ({ ...t, area: a.area }))), [areas])
  const popular = useMemo(
    () => (areas.find((a) => a.area === role)?.topics ?? []).filter((t) => t.featured).map((t) => t.name),
    [areas, role],
  )
  const aiTools = useMemo(
    () => (areas.find((a) => a.area === AI_AREA)?.topics ?? []).filter((t) => t.featured).map((t) => t.name),
    [areas],
  )
  const suggested = suggestion && role === account?.goal?.role && !popular.includes(suggestion) ? [suggestion] : []
  // Every pick sits in "Your choices" and leaves the row it came from; un-picking puts it back there.
  const notPicked = (names) => names.filter((t) => !techs.includes(t))

  const toggle = (name) => setTechs((list) => (list.includes(name) ? list.filter((t) => t !== name) : [...list, name]))

  const add = (name) => {
    if (!techs.includes(name)) setTechs([...techs, name])
    setError(null)
  }

  // Choosing an answer opens the next open question. The short pause lets the choice register visually.
  const advance = (to) => setTimeout(() => setStep(to), 180)
  const pickRole = (name) => {
    if (name !== role) setTechs(picks)
    setRole(name)
    advance(level ? 3 : 2)
  }
  const pickLevel = (name) => {
    setLevel(name)
    advance(3)
  }

  // Starts the first technology now; the others wait in the queue and Result starts the next.
  const start = async (list = techs) => {
    if (!(await mayReplaceOpenDrill())) return
    setBusy(true)
    setError(null)
    try {
      if (account.goal?.role !== role || account.goal?.level !== level) {
        setAccount(await setGoal({ role, level }))
      }
      await startDrill(list[0], QUESTIONS_PER_DRILL)
      try {
        sessionStorage.setItem(QUEUE_KEY, JSON.stringify(list.slice(1)))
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
  const starter = starterSet(role, level)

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
          <div className="ndr__grid ndr__grid--2">
            {ROLES.map((r) => (
              <Option key={r.name} item={r} pressed={r.name === role} onClick={() => pickRole(r.name)} />
            ))}
          </div>
        </Step>
        <Step n={2} step={step} title="What level are you aiming for?" label="Level" value={level} onEdit={() => setStep(2)}>
          <div className="ndr__grid">
            {LEVELS.map((l) => (
              <Option key={l.name} item={l} pressed={l.name === level} onClick={() => pickLevel(l.name)} />
            ))}
          </div>
        </Step>
        <Step n={3} step={step} title="Which technologies?" label="Technology">
          {starter.length > 0 && (
            <button type="button" className="ndr__auto" disabled={busy} onClick={() => start(starter)}>
              <span className="ndr__auto-text">
                <strong>Not sure? Pick for me</strong>
                <span className="small">
                  Start right away with the basics for a {level} {role}: {starter.join(', ')}.
                </span>
              </span>
              <span className="cluster" style={{ gap: 4 }} aria-hidden="true">
                {starter.map((t) => (
                  <TechLogo key={t} name={t} size={18} />
                ))}
                <ArrowRight />
              </span>
            </button>
          )}
          <TechSearch topics={allTopics} techs={techs} onAdd={add} />
          {[
            ['Your choices', techs],
            ['Suggested for you', notPicked(suggested)],
            [`Popular for ${role}`, notPicked(popular)],
            ['AI', notPicked(aiTools)],
          ]
            .filter(([, names]) => names.length)
            .map(([title, names]) => (
              <Fragment key={title}>
                <p className="small">{title}</p>
                <TechRow names={names} techs={techs} onToggle={toggle} />
              </Fragment>
            ))}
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
          <span className="mono small">Step {step} of 3</span>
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
            <button type="button" className="btn btn--primary btn--sm" disabled={!techs.length || busy} onClick={() => start()}>
              {busy ? 'Preparing…' : 'Start Drill'} <ArrowRight />
            </button>
          </>
        )}
      </footer>
    </div>
  )
}

// Done steps collapse to a row; clicking anywhere on it opens the step again.
// Later steps stay locked until the one before is answered.
function Step({ n, step, title, label, value, onEdit, children }) {
  if (n < step) {
    return (
      <li>
        <button type="button" className="ndr__row ndr__row--done" onClick={onEdit} aria-label={`${label}: ${value}. Change`}>
          <span className="ndr__badge is-done" aria-hidden="true">
            <CheckIcon />
          </span>
          <span className="small">{label}</span>
          <strong className="ndr__value">{value}</strong>
          <span className="ndr__edit" aria-hidden="true">
            Change
          </span>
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
      <span className="ndr__option-icon">{item.icon}</span>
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
          <button
            key={t}
            type="button"
            className="ndr__tech"
            aria-pressed={on}
            aria-label={on ? `Remove ${t}` : undefined}
            onClick={() => onToggle(t)}
          >
            <TechLogo name={t} size={16} />
            {t}
            {on && <RemoveIcon />}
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
const RemoveIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" {...svg}>
    <path d="M18 6 6 18M6 6l12 12" />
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

// Technology search: suggestions appear as you type (names and aliases, best matches first).
// A near-miss of a listed name offers "Did you mean"; any other name is checked by the server before it is added.
// Arrow keys move, Enter adds, Escape clears.
function TechSearch({ topics, techs, onAdd }) {
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)
  const [focused, setFocused] = useState(false)
  // The model's guess for a name that is not listed: { for, valid, name, suggestion } or { for, error }.
  const [guess, setGuess] = useState(null)
  const query = keyOf(q)
  const matches = useMemo(() => {
    if (!query) return []
    const hits = []
    for (const t of topics) {
      const names = [t.name, ...t.aliases].map(keyOf)
      if (names.some((n) => n.startsWith(query))) hits.push([0, t])
      else if (names.some((n) => n.includes(query))) hits.push([1, t])
    }
    return hits
      .sort((a, b) => a[0] - b[0] || a[1].name.localeCompare(b[1].name))
      .slice(0, 8)
      .map(([, t]) => t)
  }, [topics, query])
  // Offer the typed name as its own technology unless it is a listed name or alias.
  const typed = q.trim().replace(/ +/g, ' ')
  const exact = topics.some((t) => [t.name, ...t.aliases].some((n) => keyOf(n) === query))
  // Not listed: after a short pause the server checks the name (the model guesses typos and abbreviations,
  // "kfk" → Kafka) and offers its guess; gibberish shows nothing to add.
  const unknown = !exact && !matches.length && CUSTOM_NAME.test(typed) ? typed : null
  useEffect(() => {
    if (!unknown) return
    let live = true
    const timer = setTimeout(() => {
      checkTechnology(unknown)
        .then((r) => live && setGuess({ for: unknown, ...r }))
        .catch((e) => live && setGuess({ for: unknown, error: e.message }))
    }, GUESS_DELAY_MS)
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [unknown])
  const found = guess?.for === unknown ? guess : null
  const pick = found && !found.error && (found.valid ? found.name : found.suggestion)
  const guessed = pick ? [{ name: pick, area: 'Not listed', guessed: keyOf(pick) !== query }] : []
  const options = unknown ? guessed : matches
  const open = focused && query.length > 0

  const addName = (name) => {
    onAdd(name)
    setQ('')
    setActive(0)
  }
  const choose = (t) => addName(t.name)
  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((i) => Math.min(i + 1, options.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (options[active]) choose(options[active])
    } else if (e.key === 'Escape') {
      setQ('')
    }
  }

  return (
    <div className="ndr__combo">
      <div className="ndr__search">
        <SearchIcon />
        <input
          className="ndr__search-input"
          role="combobox"
          aria-expanded={open}
          aria-controls="tech-results"
          aria-activedescendant={open && options[active] ? `tech-opt-${active}` : undefined}
          aria-autocomplete="list"
          aria-label="Search technologies"
          placeholder="Search technologies, e.g. Jira or Docker"
          maxLength={40}
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            setActive(0)
          }}
          onKeyDown={onKeyDown}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
      </div>
      {open && (
        <ul className="ndr__menu" id="tech-results" role="listbox" aria-label="Technologies">
          {options.length === 0 && (
            <li className="ndr__menu-empty">
              {!unknown
                ? `No technology matches “${q.trim()}”. Names use letters, digits, spaces and . + # - /`
                : !found
                  ? `Looking up “${typed}”…`
                  : (found.error ?? `Nothing found for “${typed}”. Check the spelling.`)}
            </li>
          )}
          {options.map((t, i) => {
            const added = techs.includes(t.name)
            return (
              <li
                key={t.name}
                id={`tech-opt-${i}`}
                role="option"
                aria-selected={i === active}
                className="ndr__menu-item"
                onMouseDown={(e) => e.preventDefault()} // keep focus in the input
                onMouseEnter={() => setActive(i)}
                onClick={() => choose(t)}
              >
                <TechLogo name={t.name} size={18} />
                <span className="ndr__menu-name">{t.guessed ? `Did you mean “${t.name}”?` : t.name}</span>
                <span className="ndr__menu-area">{added ? 'Added' : t.area}</span>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
