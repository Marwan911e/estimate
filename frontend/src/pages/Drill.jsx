import { Fragment, useEffect, useRef, useState } from 'react'
import { useRouter } from '../router.jsx'
import { closeDrill, currentDrill, passQuestion, previousQuestion, sendAnswer } from '../api/client.js'
import TechLogo from '../components/TechLogo.jsx'
import { LogoMark } from '../components/Icons.jsx'
import { MINUTES_PER_DRILL, QUEUE_KEY } from './Goal.jsx'

const MAX_ANSWER_CHARS = 2000
const LETTERS = 'ABCDEFGH'

function readQueue() {
  try {
    return JSON.parse(sessionStorage.getItem(QUEUE_KEY)) ?? []
  } catch {
    return []
  }
}

// The unsent answer per Drill, in localStorage. Storage may be blocked: then it is simply not kept.
const typed = {
  key: (id) => `drill-answer:${id}`,
  load(id) {
    try {
      return localStorage.getItem(typed.key(id)) ?? ''
    } catch {
      return ''
    }
  },
  save(id, text) {
    try {
      if (text) localStorage.setItem(typed.key(id), text)
      else localStorage.removeItem(typed.key(id))
    } catch {
      // not kept
    }
  },
}

// A Drill (PDR-003) as a chat: questions on the left, answers on the right. The Drill lives on the server,
// so a reload continues where it was. A question with `options` is multiple choice: the answer is the text
// of the option picked, and the written composer is hidden (Pass and Previous stay available).
export default function Drill() {
  const { navigate } = useRouter()
  const [drill, setDrill] = useState(null)
  const [answer, setAnswer] = useState('')
  const [pending, setPending] = useState(null) // { text } while a turn runs; text is null for Pass and Previous
  const [error, setError] = useState(null)
  const [queue] = useState(readQueue)
  const end = useRef(null)
  const input = useRef(null)

  useEffect(() => {
    currentDrill()
      .then((d) => {
        if (!d) navigate('/goal')
        else if (d.status === 'FINISHED') navigate('/result')
        else {
          setDrill(d)
          setAnswer(d.draft || typed.load(d.id))
        }
      })
      .catch((e) => setError(e.message))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once
  }, [])

  useEffect(() => {
    end.current?.scrollIntoView?.({ block: 'end' })
  }, [drill, pending])

  // The answer being typed survives Save and exit and reloads (this browser only).
  useEffect(() => {
    if (drill) typed.save(drill.id, answer)
  }, [drill, answer])

  const busy = pending !== null

  // After a timeout or a dropped connection the turn may still have gone through on the server (the answer is
  // stored once the model has replied). Ask the server what the Drill looks like now and show that, instead of
  // leaving the user with an error and an answer they might send twice. Returns true if the Drill had moved on.
  const resync = async () => {
    try {
      const latest = await currentDrill()
      if (!latest || latest.id !== drill.id) return false
      if (latest.status === 'FINISHED') {
        navigate('/result')
        return true
      }
      if (latest.answered === drill.answered && latest.messages.length === drill.messages.length) return false
      setDrill(latest)
      setAnswer(latest.draft ?? '')
      return true
    } catch {
      return false
    }
  }

  const call = async (action, text = null) => {
    setPending({ text })
    setError(null)
    try {
      const updated = await action()
      if (updated.status === 'FINISHED') {
        navigate('/result')
        return
      }
      setDrill(updated)
      setAnswer(updated.draft ?? '')
      input.current?.focus()
    } catch (e) {
      if ((e.timeout || e.network) && (await resync())) return
      setError(e.message)
      if (text) setAnswer(text)
    } finally {
      setPending(null)
    }
  }

  const send = (text) => {
    const value = text.trim()
    if (!value || busy) return
    setAnswer('')
    call(() => sendAnswer(drill.id, value), value)
  }

  const endDrill = async () => {
    if (drill.answered > 0 && !window.confirm('End this Drill? Your answers so far will be lost.')) return
    await closeDrill(drill.id).catch(() => {})
    navigate('/home')
  }

  if (!drill) {
    return error ? (
      <p className="callout callout--goal" role="alert">
        {error}
      </p>
    ) : (
      <p className="muted" aria-live="polite">
        Loading your Drill…
      </p>
    )
  }

  const total = drill.questionCount
  const minutesLeft = Math.ceil(((total - drill.answered) * MINUTES_PER_DRILL) / total) + queue.length * MINUTES_PER_DRILL
  const open = [...drill.messages].reverse().find((m) => m.role === 'assistant')
  const options = open?.options ?? []

  return (
    <div className="drl">
      <div className="drl__top">
        <header className="drl__bar">
          <button type="button" className="drl__exit" onClick={() => navigate('/home')}>
            <XIcon /> <span className="drl__exit-text">Save and exit</span>
          </button>
          <div className="drl__context">
            <span className="drl__tech">
              <TechLogo name={drill.technology} size={16} /> {drill.technology}
            </span>
            {queue[0] && (
              <span className="drl__next hide-mobile">
                <ChevronIcon /> <TechLogo name={queue[0]} size={16} /> {queue[0]}
              </span>
            )}
          </div>
          <div className="drl__meta">
            <span className="mono">
              Q {drill.questionNumber} of ~{total}
            </span>
            <span className="drl__time">
              <TimerIcon /> <span className="hide-mobile">About </span>
              {minutesLeft} min<span className="hide-mobile"> left</span>
            </span>
          </div>
        </header>
        <div
          className="drl__progress"
          role="progressbar"
          aria-label={`${drill.answered} of ${total} questions answered`}
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={drill.answered}
        >
          <span style={{ width: `${(drill.answered / total) * 100}%` }} />
        </div>
      </div>

      <div className="drl__thread" aria-live="polite">
        {drill.messages.map((m, i) =>
          m.role === 'assistant' ? (
            <Fragment key={i}>
              {m.note && <Note text={m.note} />}
              <Question
                m={m}
                repeat={repeatOf(drill.messages, i)}
                chosen={drill.messages[i + 1]?.content}
                open={m === open && !busy}
                onPick={send}
              />
            </Fragment>
          ) : (
            <Answer key={i} m={m} explained={Boolean(drill.messages[i + 1]?.note)} />
          ),
        )}
        {busy && pending.text && <div className="drl__you">{pending.text}</div>}
        {busy && (
          <div className="drl__ai" role="status">
            <Avatar />
            <span className="drl__typing">
              <span className="drl__dots" aria-hidden="true">
                <span /> <span /> <span />
              </span>
              Writing the next question
            </span>
          </div>
        )}
        {error && (
          <p className="callout callout--goal" role="alert">
            {error}
          </p>
        )}
        <div ref={end} className="drl__end" />
      </div>

      <div className="drl__composer">
        <div className="drl__actions">
          <button type="button" className="drl__pill" disabled={busy} onClick={() => call(() => passQuestion(drill.id))}>
            <HelpIcon /> Not familiar with this
          </button>
          <button
            type="button"
            className="drl__pill"
            disabled={busy || drill.answered === 0}
            onClick={() => call(() => previousQuestion(drill.id))}
          >
            Previous question
          </button>
          <button type="button" className="drl__pill drl__pill--end" disabled={busy} onClick={endDrill}>
            End Drill
          </button>
        </div>
        {options.length === 0 && (
          <form
            className="drl__input"
            onSubmit={(e) => {
              e.preventDefault()
              send(answer)
            }}
          >
            <label htmlFor="drill-answer" className="drl__sr">
              Your answer
            </label>
            <textarea
              id="drill-answer"
              ref={input}
              rows={Math.min(6, Math.max(1, answer.split('\n').length))}
              maxLength={MAX_ANSWER_CHARS}
              placeholder={busy ? 'Wait for the next question' : 'Type your answer'}
              value={answer}
              disabled={busy}
              onChange={(e) => setAnswer(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  send(answer)
                }
              }}
            />
            {answer.length > MAX_ANSWER_CHARS * 0.8 && (
              <span className="small mono">
                {answer.length}/{MAX_ANSWER_CHARS}
              </span>
            )}
            <button type="submit" className="drl__send" disabled={busy || !answer.trim()} aria-label="Send answer">
              <ArrowUpIcon />
            </button>
          </form>
        )}
        <p className="small drl__hint">
          {options.length > 0
            ? 'Pick one option above, or press Not familiar with this.'
            : 'Enter sends, Shift+Enter adds a line. Spelling does not count.'}
        </p>
      </div>
    </div>
  )
}

// A question asked again after a message that did not count: 'same' (identical words), 'reworded' or null.
function repeatOf(messages, i) {
  const m = messages[i]
  const earlier = messages.slice(0, i).findLast((e) => e.role === 'assistant' && e.questionNumber === m.questionNumber)
  if (!earlier) return null
  return earlier.content.trim() === m.content.trim() ? 'same' : 'reworded'
}

// The interviewer's remark on a message that was not an answer: context, not a question.
function Note({ text }) {
  return (
    <div className="drl__ai drl__ai--note">
      <span className="drl__avatar drl__avatar--note" aria-hidden="true">
        <ChatIcon />
      </span>
      <p className="drl__note">
        <span className="drl__note-label">Note</span>
        {text}
      </p>
    </div>
  )
}

function Question({ m, repeat, chosen, open, onPick }) {
  const options = m.options ?? []
  if (repeat === 'same') {
    return (
      <div className="drl__ai drl__ai--again">
        <span className="drl__avatar drl__avatar--ghost" aria-hidden="true" />
        <div className="drl__q">
          <span className="drl__label mono">Question {m.questionNumber}, again</span>
          <QuestionText className="drl__text drl__text--again" text={m.content} />
          {options.length > 0 && <Choices options={options} chosen={chosen} open={open} onPick={onPick} />}
        </div>
      </div>
    )
  }
  return (
    <div className="drl__ai">
      <Avatar />
      <div className="drl__q">
        <span className="drl__label mono">
          Question {m.questionNumber}
          {repeat === 'reworded' ? ' · Reworded' : ` · ${options.length ? 'Multiple choice' : 'Written'}`}
          {m.difficulty && !repeat ? ` · ${m.difficulty}` : ''}
        </span>
        <QuestionText className="drl__text" text={m.content} />
        {options.length > 0 ? (
          <Choices options={options} chosen={chosen} open={open} onPick={onPick} />
        ) : (
          m.depth && <span className="drl__depth">Expected depth: {m.depth}</span>
        )}
        {options.length > 0 && <span className="drl__depth">Choose one answer</span>}
      </div>
    </div>
  )
}

function Choices({ options, chosen, open, onPick }) {
  return (
    <div className="drl__choices" role="group" aria-label="Options">
      {options.map((o, i) => (
        <button
          key={o}
          type="button"
          className="drl__choice"
          aria-pressed={o === chosen}
          disabled={!open}
          onClick={() => onPick(o)}
        >
          <span className="mono">{LETTERS[i]}</span> {o}
        </button>
      ))}
    </div>
  )
}

// `explained`: the interviewer's note right after says why the message did not count.
function Answer({ m, explained }) {
  if (m.passed) return <div className="drl__you drl__you--muted">Passed</div>
  return (
    <div className="drl__you-wrap">
      <div className="drl__you">{m.content}</div>
      {m.counted === false &&
        (explained ? (
          <span className="drl__tag">Not counted</span>
        ) : (
          <span className="small">Not counted as an answer. Answer the question, or pass.</span>
        ))}
      {m.forced && <span className="drl__tag">Counted (no retries left)</span>}
    </div>
  )
}

const Avatar = () => (
  <span className="drl__avatar" aria-hidden="true">
    <LogoMark size={18} />
  </span>
)

const svg = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }
const XIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" {...svg}>
    <path d="M18 6 6 18M6 6l12 12" />
  </svg>
)
const ChevronIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" {...svg}>
    <path d="m9 18 6-6-6-6" />
  </svg>
)
const TimerIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" {...svg}>
    <circle cx="12" cy="13" r="8" />
    <path d="M12 9v4l2 2M10 2h4" />
  </svg>
)
const HelpIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" {...svg}>
    <circle cx="12" cy="12" r="9" />
    <path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17h.01" />
  </svg>
)
const ChatIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" {...svg}>
    <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z" />
  </svg>
)
const ArrowUpIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" {...svg}>
    <path d="M12 19V5M5 12l7-7 7 7" />
  </svg>
)

// Questions are plain text; a ``` fenced part (the model's code samples) shows as a code block, without the language tag.
function QuestionText({ className, text }) {
  return (
    <div className={className}>
      {text.split('```').map((part, i) => {
        if (i % 2 === 0) return part.trim() && <p key={i}>{part.trim()}</p>
        const code = part.replace(/^[\w+-]*\n/, '').replace(/\n$/, '')
        return (
          <pre key={i} className="drl__code">
            <code>{code}</code>
          </pre>
        )
      })}
    </div>
  )
}
