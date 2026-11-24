import { useEffect, useRef, useState } from 'react'
import { nextInterviewMessage } from '../api/client.js'

const MAX_ANSWER_CHARS = 2000

// The live AI interview: questions come from Qwen2.5 through the backend, which adds the
// hidden assessment prompt. This page only knows the visible questions and answers.
export default function Interview() {
  const [messages, setMessages] = useState([])
  const [answer, setAnswer] = useState('')
  const [progress, setProgress] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const endRef = useRef(null)

  const started = messages.length > 0
  const finished = progress?.finished === true

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'end' })
  }, [messages, loading])

  const ask = async (conversation) => {
    setLoading(true)
    setError(null)
    try {
      const data = await nextInterviewMessage(conversation)
      setMessages([...conversation, { role: 'assistant', content: data.reply }])
      setProgress(data)
      return true
    } catch (e) {
      setError(e.message)
      return false
    } finally {
      setLoading(false)
    }
  }

  const start = () => {
    setMessages([])
    setProgress(null)
    setAnswer('')
    ask([])
  }

  const send = async (e) => {
    e?.preventDefault()
    const text = answer.trim()
    if (!text || loading || finished) return
    const conversation = [...messages, { role: 'user', content: text }]
    setMessages(conversation)
    const ok = await ask(conversation)
    if (ok) {
      setAnswer('')
    } else {
      // Keep the answer in the box so it can be sent again.
      setMessages(messages)
    }
  }

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) send(e)
  }

  if (!started && !loading) {
    return (
      <section className="card card--roomy stack" style={{ maxWidth: 680, margin: '0 auto' }}>
        <p className="kicker kicker--caps">Live AI interview · Qwen2.5</p>
        <h1 className="h1">Find your area and level</h1>
        <p className="lead">
          The interviewer asks 6 questions, one at a time. The first 3 cover Backend, Frontend and DevOps to find
          your strongest area. The last 3 go deeper there. Then you get your level and what to learn next.
        </p>
        <p className="small">
          Answers are sent to the FH Dortmund AI server to be evaluated. They are not saved. Write “I don’t know” to
          skip a question.
        </p>
        {error && (
          <p className="callout callout--goal" role="alert">
            {error}
          </p>
        )}
        <button type="button" className="btn btn--primary" onClick={start}>
          Start interview
        </button>
      </section>
    )
  }

  const shownQuestion = progress && !finished ? progress.questionNumber : null

  return (
    <div className="stack" style={{ maxWidth: 760, margin: '0 auto', width: '100%' }}>
      {progress && (
        <div className="stack stack--sm">
          <div className="spread mono" style={{ fontSize: 14 }}>
            <span>{finished ? 'Interview finished' : `Question ${shownQuestion} / ${progress.totalQuestions}`}</span>
            <span className="small">Qwen2.5</span>
          </div>
          <div
            className="progress"
            role="progressbar"
            aria-label="Interview progress"
            aria-valuemin={0}
            aria-valuemax={progress.totalQuestions}
            aria-valuenow={finished ? progress.totalQuestions : shownQuestion}
          >
            <span
              style={{
                width: `${((finished ? progress.totalQuestions : shownQuestion) / progress.totalQuestions) * 100}%`,
              }}
            />
          </div>
        </div>
      )}

      <section className="chat" aria-live="polite">
        {messages.map((m, i) => (
          <div key={i} className={`chat__msg chat__msg--${m.role === 'user' ? 'user' : 'ai'}`}>
            <span className="chat__who">{m.role === 'user' ? 'You' : 'Interviewer'}</span>
            <p className="chat__text">{m.content}</p>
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
        <button type="button" className="btn btn--primary" onClick={start}>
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
    </div>
  )
}
