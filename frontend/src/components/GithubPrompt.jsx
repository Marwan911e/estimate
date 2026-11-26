import { useEffect, useRef, useState } from 'react'
import { useRouter } from '../router.jsx'
import Thinking from './Thinking.jsx'
import TechLogo from './TechLogo.jsx'
import { CloseIcon } from './Icons.jsx'
import { savePicks } from '../drillPicks.js'

export const GITHUB_PROMPT_KEY = 'estimate:github-prompt'

// GitHub primary language → Drill topic (backend TopicCatalog names).
const TOPIC = {
  TypeScript: 'TypeScript', JavaScript: 'JavaScript', Java: 'Java', Python: 'Python', Go: 'Go', Kotlin: 'Kotlin',
  PHP: 'PHP', Rust: 'Rust', 'C++': 'C++', 'C#': 'C#', HTML: 'HTML & CSS', CSS: 'HTML & CSS', SCSS: 'HTML & CSS',
  Vue: 'Vue', Dart: 'Flutter', Swift: 'iOS', Shell: 'Linux', Dockerfile: 'Docker', HCL: 'Terraform',
}

// ponytail: reads public repos straight from the GitHub API (60 requests/hour per IP, primary language only).
// Move it to the backend when base levels are stored on the account.
async function readGithub(user) {
  const res = await fetch(`https://api.github.com/users/${encodeURIComponent(user)}/repos?per_page=100&sort=pushed`)
  if (res.status === 404) throw new Error('No GitHub user has this name. Check the spelling.')
  if (res.status === 403) throw new Error('GitHub limits how often we can ask. Try again in an hour.')
  if (!res.ok) throw new Error('Unable to reach GitHub. Check your connection and try again.')
  const repos = (await res.json()).filter((r) => !r.fork)
  const counts = {}
  for (const r of repos) {
    const topic = TOPIC[r.language]
    if (topic) counts[topic] = (counts[topic] || 0) + 1
  }
  return { repos: repos.length, techs: Object.entries(counts).sort((a, b) => b[1] - a[1]) }
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms))

// Shown once on Home after sign-up.
export default function GithubPrompt() {
  const [open, setOpen] = useState(() => {
    try {
      return sessionStorage.getItem(GITHUB_PROMPT_KEY) === '1'
    } catch {
      return false
    }
  })

  const close = () => {
    try {
      sessionStorage.removeItem(GITHUB_PROMPT_KEY)
    } catch {
      // nothing to clean up
    }
    setOpen(false)
  }

  return open ? <GithubDialog onClose={close} /> : null
}

// The GitHub analysis in a modal dialog: after sign-up on Home, or any time from the Skill Card.
export function GithubDialog({ initialUser = '', onClose }) {
  const { navigate } = useRouter()
  const [user, setUser] = useState(initialUser)
  const [phase, setPhase] = useState('ask') // ask | reading | done
  const [step, setStep] = useState(0)
  const [found, setFound] = useState([])
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const dialog = useRef(null)

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  const close = () => {
    dialog.current?.close()
    onClose()
  }

  const analyze = async (e) => {
    e.preventDefault()
    setError(null)
    setPhase('reading')
    setStep(0)
    setFound([])
    try {
      const [data] = await Promise.all([readGithub(user.trim()), wait(900)])
      setResult(data)
      savePicks(data.techs.map(([t]) => t)) // New Drill starts with these selected
      setStep(1)
      // Reveal the technologies one by one, so the reading is visible.
      for (const [t] of data.techs.slice(0, 5)) {
        await wait(450)
        setFound((f) => [...f, t])
      }
      await wait(500)
      setStep(2)
      await wait(700)
      setPhase('done')
    } catch (err) {
      setError(err.message)
      setPhase('ask')
    }
  }

  const steps = [
    { label: result ? `${result.repos} public repositories found` : 'Reading public repositories', state: step > 0 ? 'done' : 'active' },
    { label: 'Finding languages and frameworks', state: step > 1 ? 'done' : step === 1 ? 'active' : 'todo', found },
    { label: 'Matching technologies to Drills', state: step === 2 ? 'active' : 'todo' },
  ]

  return (
    <dialog ref={dialog} className="gh-dialog" onCancel={close} aria-labelledby="gh-title">
      {phase === 'ask' && (
        <form className="gh-dialog__body" onSubmit={analyze}>
          <div className="gh-dialog__head">
            <span className="gh-dialog__mark" aria-hidden="true">
              <GithubMark />
            </span>
            <button type="button" className="icon-btn" onClick={close} aria-label="Close">
              <CloseIcon />
            </button>
          </div>
          <div className="stack stack--xs">
            <h2 className="h2" id="gh-title">
              Get a base assessment from GitHub
            </h2>
            <p className="muted">
              estimate reads your public repositories and finds the technologies you use. Your first Drills then start
              there.
            </p>
          </div>
          <div className="field">
            <label className="label" htmlFor="gh-user">
              GitHub username
            </label>
            <div className="input-prefix">
              <span>github.com/</span>
              <input className="input" id="gh-user" required maxLength={39} value={user} onChange={(e) => setUser(e.target.value)} autoFocus />
            </div>
          </div>
          {error && (
            <p className="callout callout--goal" role="alert">
              {error}
            </p>
          )}
          <div className="gh-dialog__actions">
            <button type="submit" className="btn btn--primary">
              Analyze GitHub
            </button>
            <button type="button" className="btn btn--secondary" onClick={close}>
              Not now
            </button>
          </div>
        </form>
      )}

      {phase === 'reading' && (
        <div className="gh-dialog__body">
          <Thinking title="Analyzing your GitHub" subtitle="About 10 seconds." steps={steps} />
        </div>
      )}

      {phase === 'done' && (
        <div className="gh-dialog__body">
          <div className="stack stack--xs">
            <h2 className="h2" id="gh-title">
              {result.techs.length ? `Found ${result.techs.length} technologies` : 'No matching technologies found'}
            </h2>
            <p className="muted">
              {result.techs.length
                ? 'They are selected in your next Drill. A Drill confirms your level in each one.'
                : 'Your public repositories use no language we have Drills for yet. Pick technologies yourself.'}
            </p>
          </div>
          {result.techs.length > 0 && (
            <ul className="gh-dialog__techs">
              {result.techs.map(([t, n]) => (
                <li key={t} className="chip chip--static">
                  <TechLogo name={t} size={16} /> {t} <span className="mono muted">{n}</span>
                </li>
              ))}
            </ul>
          )}
          <div className="gh-dialog__actions">
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => {
                close()
                navigate('/goal')
              }}
            >
              Start a Drill
            </button>
            <button type="button" className="btn btn--secondary" onClick={close}>
              Close
            </button>
          </div>
        </div>
      )}
    </dialog>
  )
}

function GithubMark() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 0-.8.4-1.3.7-1.6-2.7-.3-5.5-1.3-5.5-6 0-1.2.5-2.3 1.3-3.1-.2-.4-.6-1.6 0-3.2 0 0 1-.3 3.4 1.2a11.5 11.5 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.6 1.6.2 2.8.1 3.2.8.8 1.3 1.9 1.3 3.2 0 4.6-2.8 5.6-5.5 5.9.5.4.9 1.1.9 2.2v3.3c0 .3.1.7.8.6A12 12 0 0 0 12 .3" />
    </svg>
  )
}
