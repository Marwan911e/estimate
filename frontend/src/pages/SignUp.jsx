import { useRouter, Link } from '../router.jsx'
import { user } from '../data/mock.js'

export default function SignUp() {
  const { navigate } = useRouter()

  const onSubmit = (e) => {
    e.preventDefault()
    // Prototype: no backend call yet. The real app POSTs to /api/auth/register.
    navigate('/welcome')
  }

  return (
    <div className="row row--hero">
      <section className="col-half stack" style={{ gap: 24 }}>
        <p className="kicker kicker--caps">AI skill assessment for tech roles</p>
        <h1 className="h1 h1--xl">How far are you from the level you want?</h1>
        <p className="lead">
          Short assessments on one technology at a time. Every question tells you how detailed the answer
          should be, and every result shows how it was reached and what to learn next.
        </p>
        <ul className="feature-list">
          <li>
            <span className="badge">Drill</span>8–10 questions on one technology, against a Goal you set
          </li>
          <li>
            <span className="badge">Resume</span>See which claims on your CV hold up
          </li>
          <li>
            <span className="badge">Job</span>Check your technical fit for a job ad before you apply
          </li>
        </ul>
      </section>

      <section className="card card--roomy col-half">
        <div className="stack stack--xs">
          <h2 className="h2" style={{ fontSize: 26 }}>
            Create your account
          </h2>
          <p className="muted">Takes under a minute. You set your Goal when you start your first Drill.</p>
        </div>
        <form className="stack" onSubmit={onSubmit}>
          <div className="field">
            <label className="label" htmlFor="su-user">
              Username
            </label>
            <input className="input" id="su-user" defaultValue={user.username} autoComplete="username" required />
          </div>
          <div className="field">
            <label className="label" htmlFor="su-pass">
              Password
            </label>
            <input className="input" id="su-pass" type="password" defaultValue="prototype" autoComplete="new-password" required />
          </div>
          <div className="field">
            <label className="label" htmlFor="su-gh">
              GitHub username <span className="muted">(optional)</span>
            </label>
            <div className="input-prefix">
              <span>github.com/</span>
              <input className="input" id="su-gh" defaultValue={user.github} />
            </div>
            <p className="small">
              We read the languages of your public repositories to suggest a starting profile. No GitHub login,
              nothing is posted.
            </p>
          </div>
          <button type="submit" className="btn btn--primary btn--block" style={{ height: 50, fontSize: 16 }}>
            Create account
          </button>
        </form>
        <p className="muted" style={{ textAlign: 'center' }}>
          Already have an account? <Link to="/skill-card">Log in</Link>
        </p>
      </section>
    </div>
  )
}
