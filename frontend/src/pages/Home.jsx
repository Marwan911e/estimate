import { useEffect, useState } from 'react'
import { Link } from '../router.jsx'
import { getSkillCard } from '../api/client.js'
import HexChart from '../components/HexChart.jsx'
import GithubPrompt from '../components/GithubPrompt.jsx'
import { LEVELS } from '../data/mock.js'
import { ArrowUpRightIcon, BriefcaseIcon, ChevronRightIcon, ClockIcon, DocIcon, TargetIcon } from '../components/Icons.jsx'

const TYPES = [
  { to: '/goal', title: 'Drill', text: 'Test your technologies against your Goal.', time: 'About 15 min', Icon: TargetIcon },
  { to: '/resume-report', title: 'Resume Report', text: 'Test the claims in your resume.', time: 'About 25 min', Icon: DocIcon },
  { to: '/job-trial', title: 'Job Trial', text: 'Compare your skills with a job.', time: 'About 5 min', Icon: BriefcaseIcon },
]

const levelNumber = (level) => LEVELS.indexOf(level) + 1 // 0 = not assessed

export default function Home() {
  // undefined while loading, null when there is no Goal or the call failed
  const [card, setCard] = useState(undefined)

  useEffect(() => {
    getSkillCard()
      .then((c) => setCard(c.goal ? c : null))
      .catch(() => setCard(null))
  }, [])

  return (
    <>
      <h1 className="sr-only">Home</h1>
      <GithubPrompt />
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

      <SkillCardSummary card={card} />
    </>
  )
}

function SkillCardSummary({ card }) {
  if (card === undefined) {
    return (
      <p className="muted" aria-live="polite">
        Loading your Skill Card…
      </p>
    )
  }
  if (card === null) {
    return (
      <section className="card card--row spread home-nudge">
        <div className="stack stack--xs">
          <h2 className="h3">Start your first Drill</h2>
          <p className="small">Set a Goal and take one Drill to fill your Skill Card.</p>
        </div>
        <Link to="/goal" className="btn btn--primary">
          Start Drill
        </Link>
      </section>
    )
  }

  const count = (status) => card.skills.filter((s) => s.status === status).length
  const six = card.skills.slice(0, 6)
  return (
    <section className="stack stack--sm home-skills" aria-labelledby="skills-title">
      <div className="spread">
        <h2 id="skills-title" className="kicker kicker--caps">
          Skill Card · Goal: {card.goal.level} {card.goal.role}
        </h2>
        <Link to="/skill-card" className="link-arrow">
          Open <ChevronRightIcon size={14} />
        </Link>
      </div>
      <div className="home-skills__body">
        {six.length === 6 && (
          <HexChart
            skills={six.map((s) => ({ name: s.technology, short: s.technology, level: levelNumber(s.level) }))}
            goalLevel={levelNumber(card.goal.level)}
          />
        )}
        <dl className="home-stats">
          <div>
            <dt>at Goal</dt>
            <dd className="ok-text">{count('AT_GOAL')}</dd>
          </div>
          <div>
            <dt>below Goal</dt>
            <dd className="goal-text">{count('BELOW_GOAL')}</dd>
          </div>
          <div>
            <dt>not assessed</dt>
            <dd>{count('NOT_ASSESSED')}</dd>
          </div>
        </dl>
      </div>
    </section>
  )
}
