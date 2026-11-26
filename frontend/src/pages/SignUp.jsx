import { useEffect, useState } from 'react'
import { Link, useRouter } from '../router.jsx'
import { useAuth } from '../auth.jsx'
import { login, register } from '../api/client.js'
import { ThemeToggle } from '../components/Layout.jsx'
import { LogoMark } from '../components/Icons.jsx'
import CodeRain from '../components/CodeRain.jsx'
import { GITHUB_PROMPT_KEY } from '../components/GithubPrompt.jsx'

// Create account or log in (TDR-003). Opens on Log in, except on '/signup'. On a protected page the
// login shows in place, and that page opens after login.
export default function SignUp() {
  const { path, navigate } = useRouter()
  const { account, setAccount } = useAuth()
  const [mode, setMode] = useState(path === '/signup' ? 'signup' : 'login')
  const [form, setForm] = useState({ username: '', password: '' })
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (account && (path === '/signup' || path === '/login')) navigate('/home')
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the account changes
  }, [account])

  const onSubmit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      if (mode === 'signup') {
        const acc = await register(form)
        try {
          sessionStorage.setItem(GITHUB_PROMPT_KEY, '1') // offer the GitHub base assessment on Home
        } catch {
          // Storage blocked: the offer is skipped, nothing else changes.
        }
        setAccount(acc)
      } else {
        setAccount(await login(form))
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const switchTo = (m) => {
    setMode(m)
    setError(null)
  }
  const field = (name) => ({ value: form[name], onChange: (e) => setForm({ ...form, [name]: e.target.value }) })
  const signup = mode === 'signup'

  return (
    <div className="landing landing--auth">
      <CodeRain />
      <header className="landing__top">
        <Link to="/" className="logo logo--lg">
          <LogoMark size={28} />
          estimate
        </Link>
        <ThemeToggle />
      </header>

      <main className="landing__center">
        <section className="landing__card" aria-labelledby="auth-title">
          <div className="landing__tabs" role="tablist" aria-label="Account">
            <button type="button" role="tab" aria-selected={signup} onClick={() => switchTo('signup')}>
              Create account
            </button>
            <button type="button" role="tab" aria-selected={!signup} onClick={() => switchTo('login')}>
              Log in
            </button>
          </div>
          <h1 className="h2" id="auth-title">
            {signup ? 'Create your account' : 'Log in to estimate'}
          </h1>
          <form className="stack" onSubmit={onSubmit}>
            <div className="field">
              <label className="label" htmlFor="su-user">
                Username
              </label>
              <input className="input" id="su-user" autoComplete="username" required minLength={3} maxLength={40} autoFocus {...field('username')} />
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
            {error && (
              <p className="callout callout--goal" role="alert">
                {error}
              </p>
            )}
            <button type="submit" className="btn btn--primary btn--block landing__submit" disabled={busy}>
              {busy ? 'Please wait…' : signup ? 'Create account' : 'Log in'}
            </button>
          </form>
        </section>
      </main>
    </div>
  )
}
