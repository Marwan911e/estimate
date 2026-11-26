import { useEffect, useRef, useState } from 'react'
import { Link, useRouter } from '../router.jsx'
import { currentDrill, getDrill, getEvaluation, retryEvaluation, startDrill } from '../api/client.js'
import Confetti from '../components/Confetti.jsx'
import LevelScale from '../components/LevelScale.jsx'
import TechLogo from '../components/TechLogo.jsx'
import Thinking from '../components/Thinking.jsx'
import { QUESTIONS_PER_DRILL, QUEUE_KEY } from './Goal.jsx'

const POLL_MS = 2000
// A dropped connection while polling is not a failed evaluation: it keeps running on the server. Retry a few times.
const MAX_NETWORK_MISSES = 5

function readQueue() {
  try {
    return JSON.parse(sessionStorage.getItem(QUEUE_KEY)) ?? []
  } catch {
    return []
  }
}

// The Drill result (PDR-003): level vs Goal, confidence, and 2–3 "learn next" items, each citing
// the answer or Pass it comes from. The evaluator runs in the background, so this page polls.
export default function Result() {
  const { path, navigate } = useRouter()
  // #/result/<id> opens a past Drill (from History); #/result opens the Drill that just finished.
  const sessionId = path.startsWith('/result/') ? path.slice('/result/'.length) : null
  const [drill, setDrill] = useState(null)
  const [evaluation, setEvaluation] = useState({ status: 'PENDING' })
  const [queue] = useState(readQueue)
  const [starting, setStarting] = useState(false)
  const [startError, setStartError] = useState(null)

  const stopped = useRef(false)
  const timer = useRef(null)
  const misses = useRef(0)
  const [retrying, setRetrying] = useState(false)

  const poll = async (id) => {
    try {
      const data = await getEvaluation(id)
      if (stopped.current) return
      misses.current = 0
      setEvaluation(data)
      if (data.status !== 'PENDING') return
    } catch (e) {
      if (stopped.current) return
      if (e.network && misses.current < MAX_NETWORK_MISSES) {
        misses.current += 1 // keep polling
      } else if (e.status !== 404) {
        setEvaluation({ status: 'FAILED', error: e.message })
        return
      }
    }
    timer.current = setTimeout(() => poll(id), POLL_MS)
  }

  useEffect(() => {
    stopped.current = false
    ;(sessionId ? getDrill(sessionId) : currentDrill())
      .then((d) => {
        if (stopped.current) return
        // Starting a new Drill closes the earlier ones, finished or not; History only links Drills that have a result.
        if (!d || (d.status !== 'FINISHED' && !(sessionId && d.status === 'CLOSED'))) {
          navigate(d ? '/drill' : '/home')
          return
        }
        setDrill(d)
        poll(d.id)
      })
      .catch((e) => setEvaluation({ status: 'FAILED', error: e.message }))
    return () => {
      stopped.current = true
      clearTimeout(timer.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once per Drill
  }, [sessionId])

  // A failed evaluation is graded again from the stored transcript; nothing the user typed is lost.
  const retry = async () => {
    setRetrying(true)
    try {
      setEvaluation(await retryEvaluation(drill.id))
      poll(drill.id)
    } catch (e) {
      setEvaluation({ status: 'FAILED', error: e.message })
    } finally {
      setRetrying(false)
    }
  }

  // Starts a Drill in `technology`; `rest` is what stays queued from New Drill.
  const start = async (technology, rest) => {
    setStarting(true)
    setStartError(null)
    try {
      await startDrill(technology, QUESTIONS_PER_DRILL)
      try {
        sessionStorage.setItem(QUEUE_KEY, JSON.stringify(rest))
      } catch {
        // no storage: nothing more is queued
      }
      navigate('/drill')
    } catch (e) {
      setStartError(e.message)
      setStarting(false)
    }
  }

  if (!drill || evaluation.status === 'PENDING') {
    return (
      <Thinking
        title="Grading your answers"
        subtitle="About 1 min. You can leave this page. Your result goes to History."
        steps={[
          { label: 'Answers saved', state: drill ? 'done' : 'active' },
          { label: `Grading ${drill?.technology ?? 'your answers'}`, state: drill ? 'active' : 'todo' },
          { label: 'Updating your Skill Card', state: 'todo' },
        ]}
        onCancel={() => navigate('/home')}
        cancelLabel="Go to Home"
      />
    )
  }

  if (evaluation.status === 'FAILED') {
    return (
      <section className="res__failed stack" role="alert">
        <h1 className="h2">Grading did not finish</h1>
        <p className="callout callout--goal">{evaluation.error ?? 'Unknown error.'} Your answers are saved.</p>
        <div className="cluster">
          {drill && (
            <button type="button" className="btn btn--primary" onClick={retry} disabled={retrying}>
              {retrying ? 'Retrying…' : 'Try again'}
            </button>
          )}
          <Link to="/home" className="btn btn--secondary">
            Go to Home
          </Link>
        </div>
      </section>
    )
  }

  const r = evaluation.result
  // A REPEAT re-asks a question under the same number; the first ask is the one shown.
  const questions = drill.messages.filter(
    (m, i, all) =>
      m.role === 'assistant' && m.counted && all.findIndex((o) => o.role === 'assistant' && o.questionNumber === m.questionNumber) === i,
  )
  const answerTo = (n) => drill.messages.find((m) => m.role === 'user' && m.counted && m.questionNumber === n)
  const cited = (items, n) => items?.some((f) => f.question === n)
  const verdict = goalVerdict(r.level, r.goalLevel)

  return (
    <div className="row res">
      <Confetti key={drill.id} id={`drill:${drill.id}`} big={verdict?.reached} />
      <div className="col-main stack stack--lg">
        <section className="stack stack--sm">
          <p className="kicker mono">Drill result · {drill.questionCount} questions</p>
          <h1 className="h1 res__title">
            <TechLogo name={r.technology} size={28} />
            {r.technology}: {r.level}
          </h1>
          {verdict && <p className={`res__verdict res__verdict--${verdict.reached ? 'ok' : 'goal'}`}>{verdict.text}</p>}
          <p className="lead">
            Goal: <strong className="goal-text">{r.goalLevel}</strong> · Confidence: {r.confidence}
          </p>
          <LevelScale level={r.level} goal={r.goalLevel} />
          <p className="res__summary">{r.summary}</p>
        </section>

        <section className="res__learn stack" aria-labelledby="res-learn">
          <div className="res__learn-head">
            <h2 className="h2" id="res-learn">
              Learn next
            </h2>
            <button
              type="button"
              className="btn btn--primary"
              disabled={starting}
              onClick={() => start(r.technology, queue)}
            >
              <TechLogo name={r.technology} size={18} />
              {starting ? 'Preparing…' : `Practise ${r.technology}`}
            </button>
          </div>
          {startError && (
            <p className="callout callout--goal" role="alert">
              {startError}
            </p>
          )}
          <ol className="res__learn-list">
            {r.learnNext.map((item, i) => (
              <li key={item.text} className="res__learn-card">
                <span className="res__learn-num mono">{i + 1}</span>
                <p className="res__learn-title">{item.text}</p>
                <QuestionChip n={item.question} label={item.source === 'pass' ? `From your Pass on Q${item.question}` : `From Q${item.question}`} />
              </li>
            ))}
          </ol>
        </section>

        <section className="card stack stack--sm">
          <h2 className="h3">Question by question</h2>
          <ol className="res__qa">
            {questions.map((q) => {
              const n = q.questionNumber
              const a = answerTo(n)
              const sample = r.sampleAnswers?.find((x) => x.question === n)
              return (
                <li key={n}>
                  <details id={`res-q${n}`} className="res__q">
                    <summary>
                      <span className="mono small res__q-num">Q{n}</span>
                      <span className="res__q-text">{q.content}</span>
                      <span className="res__marks">
                        {cited(r.strengths, n) && <span className="res__mark res__mark--ok">Strength</span>}
                        {cited(r.gaps, n) && <span className="res__mark res__mark--gap">Gap</span>}
                        {!cited(r.strengths, n) && !cited(r.gaps, n) && (
                          <span className="res__mark">{a?.passed ? 'Passed' : 'Answered'}</span>
                        )}
                      </span>
                    </summary>
                    <p className={a?.passed ? 'muted res__answer' : 'res__answer'}>
                      {a?.passed ? 'You passed this question.' : (a?.content ?? 'No answer.')}
                    </p>
                    {sample && (
                      <p className="muted small res__sample">
                        <span className="res__sample-label">Sample answer</span> {sample.text}
                      </p>
                    )}
                  </details>
                </li>
              )
            })}
          </ol>
        </section>
      </div>

      <aside className="col-side stack">
        <Findings tone="ok" title="Strengths" items={r.strengths} />
        <Findings tone="gap" title="Gaps" items={r.gaps} passed={(n) => answerTo(n)?.passed} />
        <div className="res__actions">
          {queue[0] ? (
            <button type="button" className="btn btn--primary btn--block" disabled={starting} onClick={() => start(queue[0], queue.slice(1))}>
              <TechLogo name={queue[0]} size={18} />
              {`Next: ${queue[0]}`}
            </button>
          ) : (
            <Link to="/goal" className="btn btn--primary btn--block">
              Start new Drill
            </Link>
          )}
          <div className="res__links">
            <Link to="/skill-card" className="res__link">
              View Skill Card
            </Link>
            <Link to="/home" className="res__link">
              Go to Home
            </Link>
          </div>
        </div>
      </aside>
    </div>
  )
}

// All levels, lowest first, as in the backend's Goal.LEVELS. "+" means between two levels.
const LEVELS = ['Beginner', 'Junior', 'Junior+', 'Mid-level', 'Mid-level+', 'Senior']

// One plain sentence comparing the measured level with the Goal, or null for an unknown level.
// Steps count whole levels (Junior → Mid-level is one step); a "+" level one step short is "almost there".
function goalVerdict(level, goal) {
  const you = LEVELS.indexOf(level)
  const target = LEVELS.indexOf(goal)
  if (you < 0 || target < 0) return null
  if (you === target) return { reached: true, text: `You reached your Goal: ${goal}.` }
  if (you > target) return { reached: true, text: `You are ${level}. Your Goal was ${goal}: you passed it.` }
  const whole = (l) => LEVELS.filter((x) => !x.endsWith('+')).indexOf(l.replace(/\+$/, ''))
  const steps = whole(goal) - whole(level)
  const togo = steps <= 1 ? (level.endsWith('+') ? 'almost there' : 'one step to go') : `${steps} steps to go`
  return { reached: false, text: `You are ${level}. Your Goal is ${goal}: ${togo}.` }
}

// Opens the question's row in the list and scrolls to it.
function openQuestion(n) {
  const row = document.getElementById(`res-q${n}`)
  if (!row) return
  row.open = true
  row.scrollIntoView({ behavior: 'smooth', block: 'center' })
  row.querySelector('summary').focus({ preventScroll: true })
}

function QuestionChip({ n, label = `Q${n}` }) {
  return (
    <button type="button" className="res__qchip mono" onClick={() => openQuestion(n)}>
      {label}
    </button>
  )
}

const SHOWN = 2
// ponytail: rough length for "longer than 2 lines in the side column"; past it the group offers "Show full text".
const LONG = 90

// One group of findings (strengths or gaps): items clamped to 2 lines, the rest and the full text behind one toggle.
function Findings({ tone, title, items, passed = () => false }) {
  if (!items?.length) return null
  const extra = items.length - SHOWN
  const id = `res-${tone}`
  const row = (f, i) => (
    <li key={i} className="res__finding">
      <p className="res__finding-text">{f.text}</p>
      <QuestionChip n={f.question} label={passed(f.question) ? `Q${f.question} · Pass` : `Q${f.question}`} />
    </li>
  )
  return (
    <section className={`res__group res__group--${tone}`} aria-labelledby={id}>
      <h2 className="res__group-title" id={id}>
        {title} <span className="res__count">{items.length}</span>
      </h2>
      <ul className="res__findings">{items.slice(0, SHOWN).map(row)}</ul>
      {(extra > 0 || items.some((f) => f.text.length > LONG)) && (
        <details className="res__more">
          <summary>
            <span className="res__more-closed">{extra > 0 ? `Show ${extra} more` : 'Show full text'}</span>
            <span className="res__more-open">Show less</span>
          </summary>
          {extra > 0 && <ul className="res__findings">{items.slice(SHOWN).map((f, i) => row(f, i + SHOWN))}</ul>}
        </details>
      )}
    </section>
  )
}
