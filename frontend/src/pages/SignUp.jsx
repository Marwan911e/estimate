import { useEffect, useState } from 'react'
import { Link, useRouter } from '../router.jsx'
import { useAuth } from '../auth.jsx'
import { login, register } from '../api/client.js'
import { USERNAME_RULE, cleanUsername } from '../username.js'
import { ThemeToggle } from '../components/Layout.jsx'
import { LogoMark } from '../components/Icons.jsx'
import CodeRain from '../components/CodeRain.jsx'
import { GITHUB_PROMPT_KEY } from '../components/GithubPrompt.jsx'
import '../styles/password.css'

// The same rules as the backend (AccountService.register).
const RULES = [
  { label: 'At least 8 characters', test: (p) => p.length >= 8 },
  { label: 'An uppercase letter', test: (p) => /\p{Lu}/u.test(p) },
  { label: 'A number', test: (p) => /\d/.test(p) },
  { label: 'A symbol', test: (p) => /[^\p{L}\p{N}]/u.test(p) },
]
const STRENGTH = ['Too weak', 'Weak', 'Weak', 'Good', 'Strong']

// Create account or log in (TDR-003). Opens on Log in, except on '/signup'. On a protected page the
// login shows in place, and that page opens after login.
export default function SignUp() {
  const { path, navigate } = useRouter()
  const { account, setAccount } = useAuth()
  const [mode, setMode] = useState(path === '/signup' ? 'signup' : 'login')
  const [form, setForm] = useState({ username: '', password: '' })
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const [nameHint, setNameHint] = useState(null) // why characters were removed from the username

  useEffect(() => {
    if (account && (path === '/signup' || path === '/login')) navigate('/home')
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the account changes
  }, [account])

  const onSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    if (mode === 'signup' && !RULES.every((r) => r.test(form.password))) {
      setError('Your password does not meet all the rules below the password field.')
      document.getElementById('su-pass')?.focus()
      return
    }
    setBusy(true)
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
    setNameHint(null)
  }
  const onUsername = (e) => {
    const { value, hint } = cleanUsername(e.target.value)
    setForm({ ...form, username: value })
    setNameHint(hint)
  }
  const field = (name) => ({ value: form[name], onChange: (e) => setForm({ ...form, [name]: e.target.value }) })
  const signup = mode === 'signup'
  const met = RULES.map((r) => r.test(form.password))
  // Every rule met and 12 or more characters counts as strong; otherwise the number of rules met.
  const score = met.every(Boolean) ? (form.password.length >= 12 ? 4 : 3) : Math.min(met.filter(Boolean).length, 2)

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
              <input
                className="input"
                id="su-user"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                required
                minLength={3}
                maxLength={40}
                autoFocus
                aria-describedby="su-user-hint"
                value={form.username}
                onChange={onUsername}
              />
              <p id="su-user-hint" className={nameHint ? 'small callout callout--goal' : 'small muted'} role={nameHint ? 'status' : undefined}>
                {nameHint ?? (signup ? `Use ${USERNAME_RULE}. Not an email address.` : 'The username you signed up with, not your email.')}
              </p>
            </div>
            <div className="field">
              <label className="label" htmlFor="su-pass">
                Password
              </label>
              <input
                className="input"
                id="su-pass"
                type="password"
                autoComplete={signup ? 'new-password' : 'current-password'}
                required
                minLength={signup ? 8 : 1}
                maxLength={72}
                aria-describedby={signup ? 'su-pass-rules' : undefined}
                {...field('password')}
              />
              {signup && (
                <div id="su-pass-rules">
                  <div className="pw-meter" data-score={form.password ? score : 0} aria-hidden="true">
                    <span /> <span /> <span /> <span />
                  </div>
                  {form.password && <p className="pw-strength">Strength: {STRENGTH[score]}</p>}
                  <ul className="pw-rules">
                    {RULES.map((r, i) => (
                      <li key={r.label} data-ok={met[i]}>
                        {r.label}
                        <span className="sr-only">{met[i] ? ' (met)' : ' (not met)'}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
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
