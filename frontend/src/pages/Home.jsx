import { useEffect, useState } from 'react'
import { Link, useRouter } from '../router.jsx'
import { getSkillCard, listReports, startDrill } from '../api/client.js'
import HexChart from '../components/HexChart.jsx'
import { RING, strongestAxes } from '../skillAxes.js'
import GithubPrompt from '../components/GithubPrompt.jsx'
import TechLogo from '../components/TechLogo.jsx'
import { ArrowUpRightIcon, BriefcaseIcon, ChevronRightIcon, ClockIcon, DocIcon, TargetIcon } from '../components/Icons.jsx'
import { mayReplaceOpenDrill, openDrill } from '../openDrill.js'
import '../styles/home.css'

const TYPES = [
  { to: '/goal', title: 'Drill', text: 'Test your technologies against your Goal.', time: 'About 15 min', Icon: TargetIcon },
  { to: '/resume-report', title: 'Resume Report', text: 'Test the claims in your resume.', time: 'About 25 min', Icon: DocIcon },
  { to: '/job-trial', title: 'Job Trial', text: 'Compare your skills with a job.', time: 'About 5 min', Icon: BriefcaseIcon },
]

const MAX_ROWS = 6
// Recent activity shows only the newest few; the rest is on the History page.
const RECENT_ROWS = 3
// Shown on the empty chart before a Goal exists, so the shape is visible from day one.
const EMPTY_AXES = strongestAxes([])

const formatDate = (d) => d && new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

export default function Home() {
  const { navigate } = useRouter()
  // undefined while loading, null when there is no Goal or the call failed
  const [card, setCard] = useState(undefined)
  const [reports, setReports] = useState([])
  const [starting, setStarting] = useState(null)
  const [open, setOpen] = useState(null) // the Drill left with Save and exit
  const [error, setError] = useState(null)

  useEffect(() => {
    getSkillCard()
      .then((c) => setCard(c.goal ? c : null))
      .catch(() => setCard(null))
    listReports()
      .then(setReports)
      .catch(() => {})
    openDrill().then(setOpen)
  }, [])

  const drill = async (technology) => {
    if (!(await mayReplaceOpenDrill())) return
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

  return (
    <div className="stack stack--lg">
      <h1 className="sr-only">Home</h1>
      <GithubPrompt />
      {open && <ContinueDrill drill={open} />}
      <section className="stack stack--sm" aria-labelledby="start-title">
        <h2 id="start-title" className="kicker kicker--caps">
          Start an assessment
        </h2>
        <div className="type-grid">
          {TYPES.map(({ to, title, text, time, Icon }, i) => (
            <Link key={to} to={to} className={i === 0 ? 'type-tile type-tile--primary' : 'type-tile'}>
              <span className="type-tile__top">
                <span className="type-tile__icon">
                  <Icon />
                </span>
                <ArrowUpRightIcon />
              </span>
              <span className="type-tile__text">
                <span className="type-tile__title">{title}</span>
                <span className="type-tile__desc">{text}</span>
              </span>
              <span className="type-tile__meta">
                <span className="mono">
                  <ClockIcon /> {time}
                </span>
                {i === 0 && card?.suggestion && <span className="accent-text">Suggested: {card.suggestion}</span>}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {error && (
        <p className="callout callout--goal" role="alert">
          {error}
        </p>
      )}

      {card === undefined ? (
        <p className="muted" aria-live="polite">
          Loading your Skill Card…
        </p>
      ) : card === null ? (
        <EmptySkillCard />
      ) : (
        <>
          <SkillCardPreview card={card} />
          <div className="home-grid">
            <NextDrill card={card} starting={starting} onDrill={drill} />
            <RecentActivity skills={card.skills} reports={reports} open={open} />
          </div>
        </>
      )}
    </div>
  )
}

function EmptySkillCard() {
  return (
    <section className="card home-sc" aria-labelledby="sc-title">
      <div className="home-sc__chart">
        <HexChart skills={EMPTY_AXES} empty />
      </div>
      <div className="home-sc__side stack stack--sm">
        <h2 id="sc-title" className="h3">
          Your Skill Card is empty
        </h2>
        <p className="small">Set a Goal and take your first Drill. Each Drill fills in one area of the chart.</p>
        <div>
          <Link to="/goal" className="btn btn--primary">
            Start your first Drill
          </Link>
        </div>
      </div>
    </section>
  )
}

function SkillCardPreview({ card }) {
  // The Skill Card describes the user's own levels; the Goal belongs to Drills (same as the Skill Card page).
  const assessed = card.skills.filter((s) => s.level)
  const axes = strongestAxes(card.skills) // the chart: strongest assessed first, then not-assessed ones
  const strongest = assessed.length ? { technology: axes[0].name, level: axes[0].label } : null
  const goalSkills = card.skills.filter((s) => s.inGoalRole)
  const rows = (goalSkills.length ? goalSkills : card.skills).slice(0, MAX_ROWS)
  const more = card.skills.length - rows.length

  return (
    <section className="card home-sc" aria-labelledby="sc-title">
      <div className="home-sc__chart stack stack--sm">
        <HexChart skills={axes} />
      </div>
      <div className="home-sc__side stack">
        <div className="stack stack--xs">
          <h2 id="sc-title" className="h3">
            Skill Card
          </h2>
          <p className="small">
            {card.goal.role} · {assessed.length} of {card.skills.length} assessed
          </p>
        </div>
        <dl className="home-sc__stats">
          <div>
            <dt>Strongest</dt>
            <dd className="home-sc__strong">{strongest ? `${strongest.technology}, ${strongest.level}` : '–'}</dd>
          </div>
          <div>
            <dt>Assessed</dt>
            <dd>{assessed.length}</dd>
          </div>
          <div>
            <dt>Not assessed</dt>
            <dd>{card.skills.length - assessed.length}</dd>
          </div>
        </dl>
        <ul className="home-sc__list" aria-label="Technologies">
          {rows.map((s) => {
            const level = Math.floor(RING[s.level] ?? 0)
            return (
              <li key={s.technology} className="home-tech">
                <TechLogo name={s.technology} size={18} />
                <span className="home-tech__name">{s.technology}</span>
                <span className="sc__bar home-tech__bar" aria-hidden="true">
                  {[1, 2, 3, 4].map((i) => (
                    <i key={i} className={i <= level ? 'is-on' : undefined} />
                  ))}
                </span>
                <span className={`home-tech__status${s.level ? '' : ' muted'}`}>{s.level ?? 'Not assessed'}</span>
              </li>
            )
          })}
        </ul>
        <div className="home-sc__actions">
          <Link to="/skill-card" className="btn btn--secondary btn--sm">
            View Skill Card
          </Link>
          {more > 0 && <span className="small">{more} more on your Skill Card</span>}
        </div>
      </div>
    </section>
  )
}

// The unfinished Drill, above everything else so it is easy to pick up again.
function ContinueDrill({ drill }) {
  return (
    <section className="card card--tight home-continue" aria-labelledby="continue-title">
      <TechLogo name={drill.technology} size={24} />
      <div className="home-next__text">
        <h2 id="continue-title" className="h3">
          Continue your {drill.technology} Drill
        </h2>
        <span className="small">
          {drill.answered} of {drill.questionCount} questions answered
        </span>
      </div>
      <Link to="/drill" className="btn btn--primary btn--sm">
        Continue
      </Link>
    </section>
  )
}

function NextDrill({ card, starting, onDrill }) {
  if (!card.suggestion) return null
  const s = card.skills.find((x) => x.technology === card.suggestion)
  const first = card.skills.every((x) => x.status === 'NOT_ASSESSED')
  return (
    <section className="card card--tight stack stack--sm home-next-card" aria-labelledby="next-title">
      <h2 id="next-title" className="kicker kicker--caps">
        {first ? 'Start your first Drill' : 'Next Drill'}
      </h2>
      <div className="home-next">
        <TechLogo name={card.suggestion} size={24} />
        <div className="home-next__text">
          <strong>{card.suggestion}</strong>
          <span className="small">{s?.level ? `${s.level}, Goal ${s.goalLevel}` : 'Not assessed yet'}</span>
        </div>
      </div>
      {/* At the bottom, so it lines up with the last Recent activity row (both cards share one height). */}
      <button type="button" className="btn btn--primary btn--sm home-next-card__start" disabled={!!starting} onClick={() => onDrill(card.suggestion)}>
        {starting === card.suggestion ? 'Preparing…' : 'Start Drill'}
      </button>
    </section>
  )
}

// Same rows as the History page, newest first: one per drilled technology and one per Resume Report.
function RecentActivity({ skills, reports, open }) {
  const rows = [
    ...(open ? [{ key: 'open', Icon: TargetIcon, name: `${open.technology} Drill`, date: open.startedAt, result: 'In progress', to: '/drill' }] : []),
    ...skills
      .filter((s) => s.drills > 0 && s.lastDrill)
      .map((s) => ({ key: 'd-' + s.technology, Icon: TargetIcon, name: `${s.technology} Drill`, date: s.lastDrill, result: s.level ?? 'Pending', to: s.lastSessionId ? `/result/${s.lastSessionId}` : '/skill-card' })),
    ...reports.map((r) => ({
      key: 'r-' + r.id,
      Icon: DocIcon,
      name: 'Resume Report',
      date: r.createdAt,
      result: r.status === 'DONE' ? `${r.holdsUp} of ${r.claims} confirmed` : 'In progress',
      to: '/resume-report',
    })),
  ]
    .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''))
    .slice(0, RECENT_ROWS)

  return (
    <section className="card card--tight stack stack--sm" aria-labelledby="recent-title">
      <div className="spread">
        <h2 id="recent-title" className="kicker kicker--caps">
          Recent activity
        </h2>
        {rows.length > 0 && (
          <Link to="/history" className="link-arrow">
            History <ChevronRightIcon size={14} />
          </Link>
        )}
      </div>
      {rows.length === 0 ? (
        <p className="small">No Drills yet. Your results show up here.</p>
      ) : (
        <ul className="home-recent">
          {rows.map(({ key, Icon, name, date, result, to }) => (
            <li key={key}>
              <Link to={to} className="home-recent__row">
                <Icon />
                <span className="home-recent__name">{name}</span>
                <span className="home-recent__result">{result}</span>
                <span className="home-recent__date mono">{formatDate(date)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
