import { useEffect, useRef, useState } from 'react'
import { useRouter } from '../router.jsx'
import { useGoal } from '../goal.jsx'
import { MicIcon, TrendIcon } from '../components/Icons.jsx'
import { gradeDrill, nextDrillQuestion } from '../api/client.js'

const LETTERS = ['A', 'B', 'C', 'D']
const TOTAL = 8

export default function Drill() {
  const { navigate } = useRouter()
  const { goal, setRun } = useGoal()
  const drillGoal = { role: goal.role, level: goal.level, tech: goal.techs[0] || 'React' }

  // Answered questions, in order. The question on screen is `q`.
  const [history, setHistory] = useState([])
  const [q, setQ] = useState(null)
  const [busy, setBusy] = useState(null) // 'question' | 'grading' | null
  const [error, setError] = useState(null)
  const [retry, setRetry] = useState(null)
  const startedAt = useRef(0)

  const [choice, setChoice] = useState(null)
  const [text, setText] = useState('')
  const [passed, setPassed] = useState(false)
  const [partial, setPartial] = useState('')
  const [mode, setMode] = useState('written')

  const run = async (kind, fn) => {
    setBusy(kind)
    setError(null)
    try {
      await fn()
    } catch (e) {
      setError(e.message)
      setRetry(() => () => run(kind, fn))
    } finally {
      setBusy(null)
    }
  }

  const loadQuestion = (h) =>
    run('question', async () => {
      const next = await nextDrillQuestion(drillGoal, h)
      setQ(next)
      setChoice(null)
      setText('')
      setPassed(false)
      setPartial('')
      setMode('written')
      window.scrollTo(0, 0)
    })

  // First question. The flag keeps StrictMode's double effect from asking twice.
  const started = useRef(false)
  useEffect(() => {
    if (started.current) return
    started.current = true
    startedAt.current = Date.now()
    loadQuestion([])
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once on mount
  }, [])

  const index = history.length
  const isLast = index === TOTAL - 1
  const isChoice = q?.type === 'choice'
  const answered = passed || (isChoice ? choice !== null : text.trim() !== '')
  const minutesLeft = Math.max(2, (TOTAL - index - 1) * 2)

  const next = () => {
    const entry = { ...q, passed, partial: passed ? partial : '', answer: passed ? '' : isChoice ? q.options[choice] : text }
    const h = [...history, entry]
    setHistory(h)
    if (!isLast) {
      loadQuestion(h)
      return
    }
    run('grading', async () => {
      const result = await gradeDrill(drillGoal, h)
      setRun({ questions: h, result, minutes: Math.max(1, Math.round((Date.now() - startedAt.current) / 60000)) })
      navigate('/result')
    })
  }

  const header = (
    <div className="stack stack--sm">
      <div className="spread mono" style={{ fontSize: 14 }}>
        <span>
          Question <strong>{Math.min(index + 1, TOTAL)}</strong> / {TOTAL} · Technology: {drillGoal.tech}
        </span>
        <span className="small">about {minutesLeft} min left</span>
      </div>
      <div className="progress" role="progressbar" aria-label="Drill progress" aria-valuemin={0} aria-valuemax={TOTAL} aria-valuenow={index + 1}>
        <span style={{ width: `${((index + 1) / TOTAL) * 100}%` }} />
      </div>
    </div>
  )

  if (error || busy || !q) {
    return (
      <>
        {header}
        <section className="card" style={{ gap: 16 }} aria-live="polite">
          {error ? (
            <>
              <p className="callout callout--accent">
                <strong>Something went wrong.</strong> {error}
              </p>
              {retry && (
                <button type="button" className="btn btn--primary" onClick={retry}>
                  Try again
                </button>
              )}
            </>
          ) : (
            <p className="lead">{busy === 'grading' ? 'Grading your answers…' : index === 0 ? 'Preparing your first question…' : 'Choosing your next question…'}</p>
          )}
        </section>
      </>
    )
  }

  return (
    <>
      {header}

      <section className="card" style={{ gap: 20 }}>
        <div className="cluster">
          <span className="tag">Role: {drillGoal.role}</span>
          <span className="tag">Level: {q.level}</span>
          <span className="tag">{isChoice ? 'Multiple choice' : 'Written answer'}</span>
        </div>
        {q.adaptive && (
          <p className="small cluster">
            <TrendIcon />
            {q.adaptive}
          </p>
        )}
        <h1 className="h2" style={{ fontSize: 24, lineHeight: 1.3 }}>
          {q.text}
        </h1>
        {q.depth && (
          <p className="callout callout--accent">
            <strong>Expected depth:</strong> {q.depth}
          </p>
        )}

        {!passed && isChoice && (
          <div className="stack stack--sm" role="group" aria-label="Answer options">
            {q.options.map((o, k) => (
              <button key={o} type="button" className="option" aria-pressed={choice === k} onClick={() => setChoice(k)}>
                <span className="option__letter">{LETTERS[k]}</span>
                <span>{o}</span>
              </button>
            ))}
          </div>
        )}

        {!passed && !isChoice && (
          <div className="stack stack--sm">
            <div className="toggle-group" role="group" aria-label="Answer type">
              <button type="button" aria-pressed={mode === 'written'} onClick={() => setMode('written')}>
                Written
              </button>
              <button type="button" aria-pressed={mode === 'voice'} onClick={() => setMode('voice')}>
                Voice
              </button>
            </div>
            {mode === 'written' ? (
              <div className="field">
                <label className="label" htmlFor="drill-answer">
                  Your answer
                </label>
                <textarea id="drill-answer" className="textarea" rows={6} placeholder="Write your answer here…" value={text} onChange={(e) => setText(e.target.value)} />
                <span className="small">
                  Graded against what {q.level} means for {drillGoal.tech}. Spelling doesn’t count.
                </span>
              </div>
            ) : (
              <div className="voice-box">
                <button type="button" className="record-btn" aria-label="Start recording">
                  <MicIcon />
                </button>
                Voice answers are not available yet. Switch to Written to answer.
              </div>
            )}
          </div>
        )}

        {passed && (
          <div className="callout callout--goal stack stack--sm">
            <p>
              <strong>Passed. No penalty.</strong> “{q.topic}” is marked as not learned yet and goes into your Training Plan.
            </p>
            <label className="label" htmlFor="drill-partial">
              What do you know about it? <span style={{ fontWeight: 400 }}>(optional, for partial credit)</span>
            </label>
            <textarea id="drill-partial" className="textarea" rows={2} value={partial} onChange={(e) => setPartial(e.target.value)} />
          </div>
        )}
      </section>

      <div className="drill-actions">
        <button type="button" className="btn btn--secondary" onClick={() => setPassed(!passed)}>
          {passed ? 'Undo Pass' : <>Pass<span className="hide-mobile">&nbsp;· Not familiar with this</span></>}
        </button>
        <button type="button" className="btn btn--primary" onClick={next} disabled={!answered}>
          {isLast ? 'Finish and see result' : 'Next question'}
        </button>
      </div>
    </>
  )
}
