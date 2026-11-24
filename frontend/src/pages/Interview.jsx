import { useEffect, useRef, useState } from 'react'
import { nextInterviewMessage, SKIPPED_ANSWER } from '../api/client.js'
import InterviewSetup from '../components/InterviewSetup.jsx'

const MAX_ANSWER_CHARS = 2000

// The live AI interview: questions come from Qwen2.5 through the backend, which adds the
// hidden assessment prompt. This page only knows the visible questions and answers.
export default function Interview() {
  const [setup, setSetup] = useState({ topics: [], questionCount: 6 })
  // What the backend gets: real questions and the answers that counted.
  const [history, setHistory] = useState([])
  // What the candidate sees: also messages that were not answers, and the repeated questions.
  const [messages, setMessages] = useState([])
  const [answer, setAnswer] = useState('')
  const [progress, setProgress] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const endRef = useRef(null)

  const started = messages.length > 0
  const finished = progress?.finished === true
  const answered = history.filter((m) => m.role === 'user').length

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'end' })
  }, [messages, loading])

  const begin = async (chosen) => {
    setLoading(true)
    setError(null)
    try {
      const data = await nextInterviewMessage(chosen, [])
      const question = { role: 'assistant', content: data.reply }
      setHistory([question])
      setMessages([question])
      setProgress(data)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const start = (chosen) => {
    setSetup(chosen)
    setHistory([])
    setMessages([])
    setProgress(null)
    setAnswer('')
    begin(chosen)
  }

  // Back to the setup screen, keeping the last choice.
  const restart = () => {
    setHistory([])
    setMessages([])
    setProgress(null)
    setAnswer('')
    setError(null)
  }

  // "Back to topics": leave the interview. Confirm first if answers would be lost.
  const backToTopics = () => {
    if (answered > 0 && !finished && !window.confirm('Leave this interview? Your answers so far will be lost.')) return
    restart()
  }

  // "Previous question": reopen the last answered question, with the old answer in the box.
  const previous = () => {
    if (answered === 0 || loading || finished) return
    const lastAnswer = history[history.length - 2]
    const reopened = history.slice(0, -2)
    setHistory(reopened)
    setMessages(reopened)
    setAnswer(lastAnswer.content === SKIPPED_ANSWER ? '' : lastAnswer.content)
    setProgress({ ...progress, questionNumber: answered, finished: false, repeated: false })
    setError(null)
  }

  const skip = () => send(null, SKIPPED_ANSWER)

  const send = async (e, forced) => {
    e?.preventDefault()
    const text = forced ?? answer.trim()
    if (!text || loading || finished) return
    const mine = { role: 'user', content: text }
    const shownBefore = messages
    setMessages([...messages, mine])
    setLoading(true)
    setError(null)
    try {
      const data = await nextInterviewMessage(setup, [...history, mine])
      const reply = { role: 'assistant', content: data.reply }
      if (data.repeated) {
        // Not an answer: it does not count, and the same question stays open.
        setMessages([...shownBefore, { ...mine, notCounted: true }, reply])
      } else {
        setHistory([...history, mine, reply])
        setMessages([...shownBefore, mine, reply])
      }
      setProgress(data)
      if (!forced) setAnswer('')
    } catch (err) {
      // Keep the answer in the box so it can be sent again.
      setMessages(shownBefore)
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) send(e)
  }

  if (!started && !loading) {
    return <InterviewSetup initial={setup} error={error} onStart={start} />
  }

  const total = progress?.totalQuestions ?? setup.questionCount
  const done = finished ? total : answered

  return (
    <div className="stack" style={{ maxWidth: 760, margin: '0 auto', width: '100%' }}>
      {progress && (
        <div className="stack stack--sm">
          <div className="spread mono" style={{ fontSize: 14 }}>
            <span>{finished ? 'Interview finished' : `Question ${progress.questionNumber} / ${total}`}</span>
            <span className="small">{setup.topics.length ? setup.topics.join(' · ') : 'Finding your area'}</span>
          </div>
          <div
            className="progress"
            role="progressbar"
            aria-label={`${done} of ${total} questions answered`}
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={done}
          >
            <span style={{ width: `${(done / total) * 100}%` }} />
          </div>
        </div>
      )}

      <section className="chat" aria-live="polite">
        {messages.map((m, i) => (
          <div
            key={i}
            className={`chat__msg chat__msg--${m.role === 'user' ? 'user' : 'ai'}${m.notCounted ? ' chat__msg--not-counted' : ''}`}
          >
            <span className="chat__who">
              {m.role === 'user' ? 'You' : 'Interviewer'}
              {m.notCounted && ' · not counted as an answer'}
            </span>
            {m.content === SKIPPED_ANSWER && m.role === 'user' ? (
              <p className="chat__text muted">Skipped</p>
            ) : (
              <p className="chat__text">{m.content}</p>
            )}
          </div>
        ))}
        {loading && (
          <div className="chat__msg chat__msg--ai">
            <span className="chat__who">Interviewer</span>
            <p className="chat__text muted">Thinking…</p>
          </div>
        )}
        <div ref={endRef} />
      </section>

      {error && (
        <p className="callout callout--goal" role="alert">
          {error}
        </p>
      )}

      {finished ? (
        <button type="button" className="btn btn--primary" onClick={restart}>
          Start a new interview
        </button>
      ) : (
        <form className="card card--tight stack stack--sm" onSubmit={send}>
          <label className="label" htmlFor="interview-answer">
            Your answer
          </label>
          <textarea
            id="interview-answer"
            className="textarea"
            rows={4}
            maxLength={MAX_ANSWER_CHARS}
            placeholder="Write your answer… (Ctrl+Enter to send)"
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            onKeyDown={onKeyDown}
            disabled={loading}
          />
          <div className="spread">
            <span className="small">
              {answer.length} / {MAX_ANSWER_CHARS}
            </span>
            <button type="submit" className="btn btn--primary" disabled={loading || !answer.trim()}>
              {loading ? 'Waiting…' : 'Send answer'}
            </button>
          </div>
        </form>
      )}

      <div className="spread interview-nav">
        <button type="button" className="btn btn--secondary btn--sm" onClick={backToTopics} disabled={loading}>
          ← Back to topics
        </button>
        {!finished && (
          <div className="cluster" style={{ gap: 8 }}>
            <button type="button" className="btn btn--secondary btn--sm" onClick={previous} disabled={loading || answered === 0}>
              ← Previous question
            </button>
            <button type="button" className="btn btn--secondary btn--sm" onClick={skip} disabled={loading}>
              Skip →
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
