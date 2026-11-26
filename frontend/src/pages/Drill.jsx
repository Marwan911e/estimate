import { useEffect, useState } from 'react'
import { useRouter } from '../router.jsx'
import { closeDrill, currentDrill, passQuestion, previousQuestion, sendAnswer } from '../api/client.js'

const MAX_ANSWER_CHARS = 2000

// A Drill (PDR-003): one technology, one question per screen, the expected answer depth on every
// question, and Pass. The Drill lives on the server, so a reload continues where it was.
export default function Drill() {
  const { navigate } = useRouter()
  const [drill, setDrill] = useState(null)
  const [answer, setAnswer] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    currentDrill()
      .then((d) => {
        if (!d) navigate('/goal')
        else if (d.status === 'FINISHED') navigate('/result')
        else {
          setDrill(d)
          setAnswer(d.draft ?? '')
        }
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once
  }, [])

  const call = async (action) => {
    setLoading(true)
    setError(null)
    try {
      const updated = await action()
      if (updated.status === 'FINISHED') {
        navigate('/result')
        return
      }
      setDrill(updated)
      setAnswer(updated.draft ?? '')
      window.scrollTo(0, 0)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const send = (e) => {
    e?.preventDefault()
    if (answer.trim() && !loading) call(() => sendAnswer(drill.id, answer.trim()))
  }

  const leave = async () => {
    if (drill.answered > 0 && !window.confirm('Leave this Drill? Your answers so far will be lost.')) return
    await closeDrill(drill.id).catch(() => {})
    navigate('/goal')
  }

  if (!drill) {
    return error ? (
      <p className="callout callout--goal" role="alert">
        {error}
      </p>
    ) : (
      <p className="muted">Loading your Drill…</p>
    )
  }

  const total = drill.questionCount
  // The open question is the last interviewer message; a "not counted" answer before it is shown too.
  const question = [...drill.messages].reverse().find((m) => m.role === 'assistant')
  const lastNotCounted = drill.messages.at(-2)?.counted === false ? drill.messages.at(-2) : null

  return (
    <>
      <div className="stack stack--sm">
        <div className="spread mono" style={{ fontSize: 14 }}>
          <span>
            Question <strong>{drill.questionNumber}</strong> / {total} · Technology: {drill.technology}
          </span>
          <span className="small">Goal for {drill.technology}: {drill.goalLevel}</span>
        </div>
        <div
          className="progress"
          role="progressbar"
          aria-label={`${drill.answered} of ${total} questions answered`}
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={drill.answered}
        >
          <span style={{ width: `${(drill.answered / total) * 100}%` }} />
        </div>
      </div>

      <section className="card" style={{ gap: 20 }}>
        <div className="cluster">
          <span className="tag">Technology: {drill.technology}</span>
          {question.difficulty && <span className="tag">Level: {question.difficulty}</span>}
          <span className="tag">Written answer</span>
        </div>
        {lastNotCounted && (
          <p className="callout callout--goal">
            Your last message was not counted as an answer: “{lastNotCounted.content}”. Please answer the question, or
            press Pass.
          </p>
        )}
        <h1 className="h2" style={{ fontSize: 24, lineHeight: 1.3 }} aria-live="polite">
          {loading ? 'Thinking…' : question.content}
        </h1>
        {question.depth && (
          <p className="callout callout--accent">
            <strong>Expected depth:</strong> {question.depth}
          </p>
        )}
        <form className="field" onSubmit={send}>
          <label className="label" htmlFor="drill-answer">
            Your answer
          </label>
          <textarea
            id="drill-answer"
            className="textarea"
            rows={6}
            maxLength={MAX_ANSWER_CHARS}
            placeholder="Write your answer here… (Ctrl+Enter to send)"
            value={answer}
            disabled={loading}
            onChange={(e) => setAnswer(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && (e.ctrlKey || e.metaKey) && send(e)}
          />
          <span className="small">
            {answer.length} / {MAX_ANSWER_CHARS} · Spelling doesn’t count.
          </span>
        </form>
        {error && (
          <p className="callout callout--goal" role="alert">
            {error}
          </p>
        )}
      </section>

      <div className="drill-actions">
        <button type="button" className="btn btn--secondary" disabled={loading} onClick={() => call(() => passQuestion(drill.id))}>
          Pass<span className="hide-mobile">&nbsp;· Not familiar with this</span>
        </button>
        <button type="button" className="btn btn--primary" disabled={loading || !answer.trim()} onClick={send}>
          {loading ? 'Waiting…' : drill.questionNumber === total ? 'Finish and see result' : 'Next question'}
        </button>
      </div>
      <div className="spread">
        <button type="button" className="btn btn--secondary btn--sm" disabled={loading} onClick={leave}>
          ← Back to Goal
        </button>
        <button
          type="button"
          className="btn btn--secondary btn--sm"
          disabled={loading || drill.answered === 0}
          onClick={() => call(() => previousQuestion(drill.id))}
        >
          ← Previous question
        </button>
      </div>
    </>
  )
}
