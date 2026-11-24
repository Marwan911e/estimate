import { Link } from '../router.jsx'
import HexChart from '../components/HexChart.jsx'
import { skillCard, user } from '../data/mock.js'

export default function Welcome() {
  return (
    <>
      <div className="stack stack--xs">
        <p className="kicker">Account created</p>
        <h1 className="h1">Welcome, {user.username}</h1>
        <p className="lead">Your Skill Card is empty until you take a Drill. We found a few technologies on your GitHub to start from.</p>
      </div>

      <div className="row row--stretch">
        <section className="card col-half">
          <div className="spread">
            <h2 className="h2">Frontend Skill Card</h2>
            <span className="small">0 of 6 skills assessed</span>
          </div>
          <HexChart skills={skillCard.skills} goalLevel={skillCard.goalLevel} empty />
          <p className="muted">Grey means not assessed yet, not zero. Each Drill fills in one technology.</p>
        </section>

        <div className="col-side stack" style={{ gap: 24 }}>
          <section className="card card--inverse welcome-nudge">
            <p className="kicker kicker--caps">Suggested first Drill</p>
            <h2 className="h2" style={{ fontSize: 28 }}>
              React
            </h2>
            <p>Your most-used framework on GitHub. 8–10 questions, React only, about 15 minutes. You choose the role and level you are aiming for on the next step.</p>
            <div className="cluster" style={{ gap: 12 }}>
              <Link to="/goal" className="btn btn--light">
                Start React Drill
              </Link>
              <Link to="/goal" className="btn btn--outline-inverse">
                Pick another technology
              </Link>
            </div>
          </section>

          <section className="card">
            <h2 className="h3">From github.com/{user.github}</h2>
            <p className="muted">Languages and tools in your public repositories. Not assessed yet.</p>
            <div className="cluster">
              {user.githubTechs.map((t) => (
                <span key={t} className="chip chip--static">
                  {t}
                </span>
              ))}
            </div>
          </section>

          <p className="muted">
            You can also start a <Link to="/resume-report">Resume Report</Link> or a <Link to="/job-trial">Job Trial</Link> at any time.
          </p>
        </div>
      </div>
    </>
  )
}
