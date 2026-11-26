import { useEffect, useState } from 'react'
import { Link } from '../router.jsx'
import { getSkillCard, listReports } from '../api/client.js'
import { ChevronRightIcon, DocIcon, TargetIcon } from '../components/Icons.jsx'
import { openDrill } from '../openDrill.js'

// There is no session history endpoint yet, so the list is built from what exists:
// one row per drilled technology (Skill Card) and one per Resume Report. Job Trial is mock only.
// ponytail: one Drill row per technology (latest result), not per session; add an endpoint for per-session rows.

const FILTERS = [
  ['all', 'All'],
  ['drill', 'Drills'],
  ['report', 'Resume Reports'],
]

const REPORT_RESULT = {
  DONE: (r) => [`${r.holdsUp} of ${r.claims} confirmed`, 'pill--ok'],
  AWAITING_ANSWERS: () => ['Waiting for answers', 'pill--neutral'],
  EVALUATING: () => ['Checking', 'pill--neutral'],
  FAILED: () => ['Failed', 'pill--goal'],
}

const drillRow = (s) => ({
  key: 'drill-' + s.technology,
  kind: 'drill',
  Icon: TargetIcon,
  name: s.technology,
  type: s.drills > 1 ? `${s.drills} Drills` : 'Drill',
  date: s.lastDrill,
  result: s.level ?? 'Pending',
  pill: s.status === 'AT_GOAL' ? 'pill--ok' : s.level ? 'pill--goal' : 'pill--neutral',
  to: s.lastSessionId ? `/result/${s.lastSessionId}` : '/skill-card',
})

// The Drill left with Save and exit: opening it continues where it stopped.
const openRow = (d) => ({
  key: 'drill-open',
  kind: 'drill',
  Icon: TargetIcon,
  name: d.technology,
  type: 'Drill',
  date: d.startedAt,
  result: `In progress · ${d.answered} of ${d.questionCount}`,
  pill: 'pill--neutral',
  to: '/drill',
})

const reportRow = (r) => {
  const [result, pill] = (REPORT_RESULT[r.status] ?? REPORT_RESULT.AWAITING_ANSWERS)(r)
  return {
    key: 'report-' + r.id,
    kind: 'report',
    Icon: DocIcon,
    name: `Resume · ${r.claims} claims`,
    type: 'Resume Report',
    date: r.createdAt,
    result,
    pill,
    to: '/resume-report',
  }
}

const formatDate = (d) => (d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : '—')

export default function History() {
  const [rows, setRows] = useState(null)
  const [error, setError] = useState(null)
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    Promise.allSettled([getSkillCard(), listReports(), openDrill()]).then(([card, reports, open]) => {
      if (card.status === 'rejected' && reports.status === 'rejected') {
        setError(card.reason.message)
        return
      }
      const all = [
        ...(card.value?.skills ?? []).filter((s) => s.drills > 0).map(drillRow),
        ...(reports.value ?? []).map(reportRow),
        ...(open.value ? [openRow(open.value)] : []),
      ]
      all.sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''))
      setRows(all)
    })
  }, [])

  const shown = rows?.filter((r) => filter === 'all' || r.kind === filter) ?? []

  return (
    <>
      <h1 className="h1">History</h1>
      {error && (
        <p className="callout callout--goal" role="alert">
          {error}
        </p>
      )}
      {!rows && !error && (
        <p className="muted" aria-live="polite">
          Loading your assessments…
        </p>
      )}
      {rows?.length === 0 && (
        <section className="card card--row spread">
          <div className="stack stack--xs">
            <h2 className="h3">No assessments yet</h2>
            <p className="small">Your Drills and Resume Reports appear here.</p>
          </div>
          <Link to="/goal" className="btn btn--primary">
            Start Drill
          </Link>
        </section>
      )}
      {rows?.length > 0 && (
        <>
          <div className="cluster" role="group" aria-label="Filter by type">
            {FILTERS.map(([value, label]) => (
              <button key={value} type="button" className="chip" aria-pressed={filter === value} onClick={() => setFilter(value)}>
                {label}
              </button>
            ))}
          </div>
          <div className="hist">
            <div className="hist__row hist__head" aria-hidden="true">
              <span>Assessment</span>
              <span>Type</span>
              <span>Date</span>
              <span>Result</span>
              <span />
            </div>
            <ul>
              {shown.map(({ key, Icon, name, type, date, result, pill, to }) => (
                <li key={key}>
                  <Link to={to} className="hist__row">
                    <span className="hist__name">
                      <Icon />
                      {name}
                    </span>
                    <span className="hist__type">{type}</span>
                    <span className="hist__date">{formatDate(date)}</span>
                    <span>
                      <span className={`pill pill--sm ${pill}`}>{result}</span>
                    </span>
                    <ChevronRightIcon />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </>
  )
}
