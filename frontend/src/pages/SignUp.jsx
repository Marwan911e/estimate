import { useEffect, useState } from 'react'
import { useRouter } from '../router.jsx'
import { useAuth } from '../auth.jsx'
import { login, register } from '../api/client.js'

// Sign up or log in (TDR-003). After that: set a Goal first, or go to the Skill Card.
export default function SignUp() {
  const { navigate } = useRouter()
  const { account, setAccount } = useAuth()
  const [mode, setMode] = useState('signup')
  const [form, setForm] = useState({ username: '', password: '', github: '' })
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  const next = (acc) => navigate(acc.goal ? '/skill-card' : '/goal')

  useEffect(() => {
    if (account) next(account)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the account changes
  }, [account])

  const onSubmit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const acc = mode === 'signup' ? await register(form) : await login(form)
      setAccount(acc)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const field = (name) => ({ value: form[name], onChange: (e) => setForm({ ...form, [name]: e.target.value }) })
  const signup = mode === 'signup'

  return (
    <div className="row row--hero">
      <section className="col-half stack" style={{ gap: 24 }}>
        <p className="kicker kicker--caps">AI skill assessment for tech roles</p>
        <h1 className="h1 h1--xl">How far are you from the level you want?</h1>
        <p className="lead">
          Short Drills on one technology at a time. Every question tells you how detailed the answer should be, and
          every result shows how far you are from your Goal and what to learn next.
        </p>
        <ul className="feature-list">
          <li>
            <span className="badge">Goal</span>Set the role and level you are aiming for
          </li>
          <li>
            <span className="badge">Drill</span>8, 10 or 12 questions on one technology; Pass when you don’t know
          </li>
          <li>
            <span className="badge">Skill Card</span>See every technology against your Goal
          </li>
        </ul>
      </section>

      <section className="card card--roomy col-half">
        <div className="stack stack--xs">
          <h2 className="h2" style={{ fontSize: 26 }}>
            {signup ? 'Create your account' : 'Log in'}
          </h2>
          <p className="muted">{signup ? 'Takes under a minute. You set your Goal next.' : 'Welcome back.'}</p>
        </div>
        <form className="stack" onSubmit={onSubmit}>
          <div className="field">
            <label className="label" htmlFor="su-user">
              Username
            </label>
            <input className="input" id="su-user" autoComplete="username" required minLength={3} maxLength={40} {...field('username')} />
          </div>
          <div className="field">
            <label className="label" htmlFor="su-pass">
              Password {signup && <span className="muted">(at least 8 characters)</span>}
            </label>
            <input
              className="input"
              id="su-pass"
              type="password"
              autoComplete={signup ? 'new-password' : 'current-password'}
              required
              minLength={signup ? 8 : 1}
              maxLength={72}
              {...field('password')}
            />
          </div>
          {signup && (
            <div className="field">
              <label className="label" htmlFor="su-gh">
                GitHub username <span className="muted">(optional)</span>
              </label>
              <div className="input-prefix">
                <span>github.com/</span>
                <input className="input" id="su-gh" maxLength={39} {...field('github')} />
              </div>
              <p className="small">Only used to suggest Drills later. It never sets your level.</p>
            </div>
          )}
          {error && (
            <p className="callout callout--goal" role="alert">
              {error}
            </p>
          )}
          <button type="submit" className="btn btn--primary btn--block" disabled={busy} style={{ height: 50, fontSize: 16 }}>
            {busy ? 'Please wait…' : signup ? 'Create account' : 'Log in'}
          </button>
        </form>
        <p className="muted" style={{ textAlign: 'center' }}>
          {signup ? 'Already have an account? ' : 'New here? '}
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={() => {
              setMode(signup ? 'login' : 'signup')
              setError(null)
            }}
          >
            {signup ? 'Log in' : 'Create an account'}
          </button>
        </p>
      </section>
    </div>
  )
}
