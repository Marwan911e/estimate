import { useEffect, useRef, useState } from 'react'
import { Link, useRouter } from '../router.jsx'
import { currentDrill, getEvaluation, retryEvaluation, startDrill } from '../api/client.js'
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
  const { navigate } = useRouter()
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
    currentDrill()
      .then((d) => {
        if (stopped.current) return
        if (!d || d.status !== 'FINISHED') {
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
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once
  }, [])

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

  // The next queued technology from New Drill gets its own session.
  const startNext = async () => {
    setStarting(true)
    setStartError(null)
    try {
      await startDrill(queue[0], QUESTIONS_PER_DRILL)
      try {
        sessionStorage.setItem(QUEUE_KEY, JSON.stringify(queue.slice(1)))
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
  const questions = drill.messages.filter((m) => m.role === 'assistant' && m.counted)
  const answerTo = (n) => drill.messages.find((m) => m.role === 'user' && m.counted && m.questionNumber === n)

  return (
    <div className="row">
      <div className="col-main stack stack--lg">
        <section className="stack stack--sm">
          <p className="kicker mono">Drill result · {drill.questionCount} questions</p>
          <h1 className="h1 res__title">
            <TechLogo name={r.technology} size={28} />
            {r.technology}: {r.level}
          </h1>
          <p className="lead">
            Goal: <strong className="goal-text">{r.goalLevel}</strong> · Confidence: {r.confidence}
          </p>
          <LevelScale level={r.level} goal={r.goalLevel} />
          <p>{r.summary}</p>
        </section>

        <section className="card stack">
          <h2 className="h3">Question by question</h2>
          <ol className="res__qa">
            {questions.map((q) => {
              const a = answerTo(q.questionNumber)
              return (
                <li key={q.questionNumber}>
                  <span className="mono small">Q{q.questionNumber}</span>
                  <div className="stack stack--xs">
                    <strong>{q.content}</strong>
                    <p className={a?.passed ? 'muted' : 'res__answer'}>{a?.passed ? 'Passed' : a?.content}</p>
                  </div>
                </li>
              )
            })}
          </ol>
        </section>
      </div>

      <aside className="card col-side stack">
        <h2 className="h2">Learn next</h2>
        <ol className="stack stack--sm" style={{ paddingLeft: 20 }}>
          {r.learnNext.map((item) => (
            <li key={item.text}>
              <strong>{item.text}</strong>
              <p className="small">
                From your {item.source === 'pass' ? 'Pass on' : 'answer to'} question {item.question}
              </p>
            </li>
          ))}
        </ol>
        <Findings title="Strengths" items={r.strengths} />
        <Findings title="Gaps" items={r.gaps} />
        {startError && (
          <p className="callout callout--goal" role="alert">
            {startError}
          </p>
        )}
        {queue[0] ? (
          <button type="button" className="btn btn--primary btn--block" disabled={starting} onClick={startNext}>
            <TechLogo name={queue[0]} size={18} />
            {starting ? 'Preparing…' : `Start ${queue[0]}`}
          </button>
        ) : (
          <Link to="/goal" className="btn btn--primary btn--block">
            Start new Drill
          </Link>
        )}
        <Link to="/skill-card" className="btn btn--secondary btn--block">
          View Skill Card
        </Link>
        <Link to="/home" className="btn btn--secondary btn--block">
          Go to Home
        </Link>
      </aside>
    </div>
  )
}

function Findings({ title, items }) {
  if (!items?.length) return null
  return (
    <div className="stack stack--xs">
      <h3 className="label">{title}</h3>
      <ul className="stack stack--xs" style={{ paddingLeft: 20 }}>
        {items.map((f, i) => (
          <li key={i}>
            {f.text} <span className="small">(question {f.question})</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
