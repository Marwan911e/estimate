import { useEffect, useRef, useState } from 'react'
import { Link } from '../router.jsx'
import { createReport, deleteReport, extractCv, getReport, listReports, retryReport, sendReportAnswers } from '../api/client.js'
import { ChevronRightIcon, ClockIcon, DocIcon } from '../components/Icons.jsx'
import Thinking from '../components/Thinking.jsx'

const POLL_MS = 2000
// A dropped connection while polling is not a failed evaluation: it keeps running on the server. Retry a few times.
const MAX_NETWORK_MISSES = 5
const MAX_ANSWER_CHARS = 1000

const VERDICT = {
  HOLDS_UP: { label: 'Confirmed', tone: 'ok' },
  PARTLY: { label: 'Partly', tone: 'partly' },
  NOT_SHOWN: { label: 'Not confirmed', tone: 'goal' },
}

const STATUS = {
  AWAITING_ANSWERS: ['Waiting for answers', 'pill--accent-soft'],
  EVALUATING: ['Checking answers', 'pill--accent-soft'],
  FAILED: ['Not finished', 'pill--goal'],
}

const shortDate = (iso) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
const questionCount = (report) => report.claims.reduce((n, c) => n + c.questions.length, 0)

// The Resume Report (PDR-004): upload a CV (or paste its text), check the text that will be sent, answer two
// questions about every technical claim, and see which claims hold up. A claim that holds up on a catalog
// technology also shows on the Skill Card. The CV text and the report are stored with the account and can be
// deleted here at any time.
export default function ResumeReport() {
  const [view, setView] = useState('list') // list | add | check | reading | claims | answer | result
  const [phase, setPhase] = useState('file') // while reading: file (PDF to text) | claims (text to claims)
  const [reports, setReports] = useState([])
  const [file, setFile] = useState(null) // { name, pages } of the uploaded PDF
  const [text, setText] = useState('')
  const [report, setReport] = useState(null)
  const [answers, setAnswers] = useState({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const stopped = useRef(false)
  const timer = useRef(null)
  const misses = useRef(0)
  const ticket = useRef(0) // Cancel while reading: a newer ticket makes the late answer stale.

  const refresh = () => listReports().then(setReports).catch(() => {})

  useEffect(() => {
    stopped.current = false
    refresh()
    return () => {
      stopped.current = true
      clearTimeout(timer.current)
    }
  }, [])

  const run = async (action) => {
    setBusy(true)
    setError(null)
    try {
      await action()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  // Shows the reading state while action runs; on error or cancel, goes back to the given view.
  const read = async (nextPhase, back, action) => {
    const t = ++ticket.current
    setError(null)
    setPhase(nextPhase)
    setView('reading')
    try {
      const next = await action()
      if (t === ticket.current) next()
    } catch (e) {
      if (t !== ticket.current) return
      setError(e.message)
      setView(back)
    }
  }

  const cancel = () => {
    ticket.current += 1
    setView(phase === 'file' ? 'add' : 'check')
  }

  const upload = (pdf) =>
    read('file', 'add', async () => {
      const cv = await extractCv(pdf)
      return () => {
        setFile({ name: pdf.name, pages: cv.pages })
        setText(cv.text)
        setView('check')
      }
    })

  const findClaims = () =>
    read('claims', 'check', async () => {
      const created = await createReport(text)
      refresh()
      return () => {
        setReport(created)
        setAnswers({})
        setView('claims')
      }
    })

  const poll = async (id) => {
    try {
      const r = await getReport(id)
      if (stopped.current) return
      misses.current = 0
      setReport(r)
      if (r.status === 'EVALUATING') {
        timer.current = setTimeout(() => poll(id), POLL_MS)
      } else {
        refresh()
      }
    } catch (e) {
      if (stopped.current) return
      if (e.network && misses.current < MAX_NETWORK_MISSES) {
        misses.current += 1
        timer.current = setTimeout(() => poll(id), POLL_MS)
      } else {
        setError(e.message)
      }
    }
  }

  const send = () =>
    run(async () => {
      const list = report.claims.flatMap((c) => c.questions.map((q) => ({ questionId: q.id, answer: answers[q.id] ?? '' })))
      const r = await sendReportAnswers(report.id, list)
      setReport(r)
      setView('result')
      poll(r.id)
    })

  const open = (id) =>
    run(async () => {
      const r = await getReport(id)
      setReport(r)
      setAnswers({})
      setView(r.status === 'AWAITING_ANSWERS' ? 'answer' : 'result')
      if (r.status === 'EVALUATING') poll(r.id)
    })

  const retry = () =>
    run(async () => {
      const r = await retryReport(report.id)
      setReport(r)
      poll(r.id)
    })

  const remove = (id) =>
    run(async () => {
      await deleteReport(id)
      if (report?.id === id) {
        setReport(null)
        setView('list')
      }
      refresh()
    })

  const start = () => {
    setFile(null)
    setText('')
    setError(null)
    setView('add')
  }

  const toList = () => {
    clearTimeout(timer.current)
    setError(null)
    setView('list')
    refresh()
  }

  return (
    <div className={view === 'list' || view === 'result' ? 'rp' : 'rp rp--narrow'}>
      {view !== 'reading' && (
        <Back onClick={view === 'list' ? undefined : toList}>{view === 'list' ? 'Home' : 'Resume Reports'}</Back>
      )}
      {error && (
        <p className="callout callout--goal" role="alert">
          {error}
        </p>
      )}

      {view === 'list' && <List reports={reports} busy={busy} onNew={start} onOpen={open} onDelete={remove} />}
      {view === 'add' && <Add busy={busy} onFile={upload} onPaste={() => setView('check')} />}
      {view === 'check' && <Check file={file} text={text} setText={setText} onReplace={start} onContinue={findClaims} />}
      {view === 'reading' && <Reading phase={phase} onCancel={cancel} />}
      {view === 'claims' && report && <Claims report={report} file={file} onBegin={() => setView('answer')} />}
      {view === 'answer' && report && (
        <Answer report={report} answers={answers} setAnswers={setAnswers} busy={busy} onSend={send} />
      )}
      {view === 'result' && report && (
        <Result report={report} busy={busy} onRetry={retry} onDelete={() => remove(report.id)} />
      )}
    </div>
  )
}

// With onClick it is a button (inside the page flow); without, a link to Home.
function Back({ onClick, children }) {
  const content = (
    <>
      <ChevronRightIcon size={16} /> {children}
    </>
  )
  return onClick ? (
    <button type="button" className="rp-back" onClick={onClick}>
      {content}
    </button>
  ) : (
    <Link to="/home" className="rp-back">
      {content}
    </Link>
  )
}

function Steps({ current }) {
  return (
    <ol className="rp-steps" aria-label="Progress">
      {['Upload', 'Assessment', 'Report'].map((label, i) => {
        const state = i < current ? 'is-done' : i === current ? 'is-active' : undefined
        return (
          <li key={label} className={state} aria-current={i === current ? 'step' : undefined}>
            <span className="rp-steps__badge" aria-hidden="true">
              {i < current ? '✓' : i + 1}
            </span>
            {label}
          </li>
        )
      })}
    </ol>
  )
}

function Title({ title, sub, h = 'h1' }) {
  const Tag = h
  return (
    <div className="rp-title">
      <Tag className="h1">{title}</Tag>
      {sub && <p className="rp-sub">{sub}</p>}
    </div>
  )
}

function FileCard({ file, onReplace }) {
  if (!file) return null
  return (
    <div className="rp-file">
      <span className="rp-icon">
        <DocIcon />
      </span>
      <span className="rp-name">
        <strong>{file.name}</strong>
        <span>{file.pages} {file.pages === 1 ? 'page' : 'pages'}</span>
      </span>
      {onReplace && (
        <button type="button" className="rp-link" onClick={onReplace}>
          Replace
        </button>
      )}
    </div>
  )
}

function List({ reports, busy, onNew, onOpen, onDelete }) {
  return (
    <>
      <div className="rp-head">
        <Title title="Resume Reports" sub="Test the claims in your resume." />
        <button type="button" className="btn btn--primary btn--sm" onClick={onNew}>
          Start a new report
        </button>
      </div>
      {reports.length === 0 ? (
        <p className="rp-empty">No reports yet. Start one to test the claims in your resume.</p>
      ) : (
        <ul className="rp-table" style={{ '--cols': 'minmax(0, 1fr) 120px 170px auto' }}>
          <li className="rp-row rp-row--head" aria-hidden="true">
            <span>Resume</span>
            <span className="rp-hide-sm">Date</span>
            <span>Result</span>
            <span />
          </li>
          {reports.map((r) => {
            const [label, tone] =
              r.status === 'DONE' ? [`${r.holdsUp} of ${r.claims} confirmed`, r.holdsUp * 2 >= r.claims ? 'pill--ok' : 'pill--goal'] : STATUS[r.status]
            return (
              <li key={r.id} className="rp-row rp-row--link">
                <button type="button" className="rp-open" disabled={busy} onClick={() => onOpen(r.id)}>
                  <span className="rp-icon">
                    <DocIcon />
                  </span>
                  <span className="rp-name">
                    <strong>Resume report</strong>
                    <span>{r.claims} claims</span>
                  </span>
                </button>
                <span className="rp-muted rp-hide-sm">{shortDate(r.createdAt)}</span>
                <span>
                  <span className={'pill pill--sm ' + tone}>{label}</span>
                </span>
                <span className="cluster" style={{ gap: 8 }}>
                  <button type="button" className="btn btn--secondary btn--sm" disabled={busy} onClick={() => onDelete(r.id)} aria-label={`Delete the report from ${shortDate(r.createdAt)}`}>
                    Delete
                  </button>
                  <span className="rp-chevron rp-hide-sm" aria-hidden="true">
                    <ChevronRightIcon />
                  </span>
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}

function Add({ busy, onFile, onPaste }) {
  return (
    <>
      <Steps current={0} />
      <Title title="Add your resume" sub="Upload a PDF or paste the text. You check the text before we send it." />
      <label className="rp-drop">
        <span className="rp-icon">
          <DocIcon />
        </span>
        <span className="btn btn--primary btn--sm">Choose a PDF</span>
        <input type="file" accept="application/pdf" className="sr-only" disabled={busy} onChange={(e) => e.target.files[0] && onFile(e.target.files[0])} />
        PDF up to 2 MB. We read the text and do not save the file.
      </label>
      <div className="rp-footer">
        <span>The text goes to the AI provider and stays with your account until you delete it.</span>
        <button type="button" className="btn btn--secondary btn--sm" disabled={busy} onClick={onPaste}>
          Paste text instead
        </button>
      </div>
    </>
  )
}

// The text is shown before it is sent (PDR-004): hidden text in the PDF becomes visible here, and the user
// can edit or remove anything, for example contact details, before it leaves the app.
function Check({ file, text, setText, onReplace, onContinue }) {
  const length = text.trim().length
  return (
    <>
      <Steps current={0} />
      <Title title="Check the text" sub="This text goes to the AI. Remove anything you do not want to send, such as contact details." />
      <FileCard file={file} onReplace={onReplace} />
      <textarea
        className="textarea"
        rows={14}
        value={text}
        maxLength={20000}
        onChange={(e) => setText(e.target.value)}
        aria-label="Resume text"
        placeholder="Paste your resume here."
      />
      <div className="rp-footer">
        <span>{length.toLocaleString()} of 100 to 20,000 characters</span>
        <button type="button" className="btn btn--primary btn--sm" disabled={length < 100} onClick={onContinue}>
          Find my claims
        </button>
      </div>
    </>
  )
}

function Reading({ phase, onCancel }) {
  const file = phase === 'file'
  return (
    <Thinking
      title="Reading your resume"
      subtitle="About 30 seconds. Stay on this page."
      steps={[
        { label: 'Resume uploaded', state: file ? 'active' : 'done' },
        { label: 'Finding claims', state: file ? 'todo' : 'active' },
        { label: 'Setting the question level', state: 'todo' },
      ]}
      onCancel={onCancel}
    />
  )
}

function Claims({ report, file, onBegin }) {
  const n = report.claims.length
  return (
    <>
      <Steps current={1} />
      <Title title={`We found ${n} ${n === 1 ? 'claim' : 'claims'} to check`} sub="You get questions on each claim, at the level your resume states." />
      <FileCard file={file} />
      <ul className="rp-table" style={{ '--cols': 'minmax(0, 1fr) auto' }}>
        {report.claims.map((c) => (
          <li key={c.id} className="rp-row">
            <span className="rp-name">
              <strong>{c.technology ?? 'Other'}</strong>
              <span>“{c.label}”</span>
            </span>
            <span className="rp-mono">{c.claimedLevel ?? 'n/a'}</span>
          </li>
        ))}
      </ul>
      <div className="rp-footer">
        <span>
          <ClockIcon /> {questionCount(report)} questions. You can skip any question.
        </span>
        <button type="button" className="btn btn--primary btn--sm" onClick={onBegin}>
          Begin assessment
        </button>
      </div>
    </>
  )
}

function Answer({ report, answers, setAnswers, busy, onSend }) {
  const total = questionCount(report)
  const answered = Object.values(answers).filter((a) => a.trim()).length
  return (
    <>
      <Steps current={1} />
      <Title title="Answer the questions" sub="Answer in 2 to 4 sentences. A claim you do not answer cannot be confirmed." />
      {report.claims.map((c) => (
        <section key={c.id} className="card stack stack--sm" aria-label={c.technology ?? c.label}>
          <span className="rp-name">
            <strong>{c.technology ?? 'Other'}</strong>
            <span>
              “{c.label}”{c.claimedLevel && ` · ${c.claimedLevel}`}
            </span>
          </span>
          {c.questions.map((q) => (
            <label key={q.id} className="field">
              <span className="label">{q.text}</span>
              <textarea
                className="textarea"
                rows={3}
                maxLength={MAX_ANSWER_CHARS}
                value={answers[q.id] ?? ''}
                onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
              />
            </label>
          ))}
        </section>
      ))}
      <div className="rp-footer">
        <span role="status">
          {answered} of {total} answered
        </span>
        <button type="button" className="btn btn--primary btn--sm" disabled={busy} onClick={onSend}>
          Send answers
        </button>
      </div>
    </>
  )
}

function Result({ report, busy, onRetry, onDelete }) {
  if (report.status === 'EVALUATING') {
    return (
      <Thinking
        title="Checking your answers"
        subtitle="A separate evaluator judges each claim from your answers. This takes a few seconds."
        steps={[
          { label: 'Answers sent', state: 'done' },
          { label: 'Judging each claim', state: 'active' },
          { label: 'Writing the report', state: 'todo' },
        ]}
      />
    )
  }
  if (report.status === 'FAILED') {
    return (
      <section className="stack" role="alert">
        <p className="callout callout--goal">The evaluation did not finish: {report.error ?? 'unknown error'}</p>
        <div className="rp-actions">
          <button type="button" className="btn btn--primary btn--sm" disabled={busy} onClick={onRetry}>
            Try again
          </button>
          <button type="button" className="btn btn--secondary btn--sm" disabled={busy} onClick={onDelete}>
            Delete report and resume
          </button>
        </div>
      </section>
    )
  }
  const confirmed = report.claims.filter((c) => c.verdict === 'HOLDS_UP').length
  const total = report.claims.length
  const drillable = report.claims.find((c) => c.verdict !== 'HOLDS_UP' && c.technology)
  return (
    <>
      <div className="rp-head">
        <div className="rp-title" style={{ gap: 8 }}>
          <span className="rp-kicker">Resume report · {shortDate(report.createdAt)}</span>
          <h1 className="rp-headline">
            <span className={'rp-big ' + (confirmed * 2 >= total ? 'is-ok' : 'is-goal')}>
              {confirmed} of {total}
            </span>
            claims confirmed
          </h1>
        </div>
        <div className="rp-actions">
          <button type="button" className="btn btn--secondary btn--sm" disabled={busy} onClick={onDelete}>
            Delete report and resume
          </button>
          {drillable ? (
            <Link to="/goal" className="btn btn--primary btn--sm">
              Drill {drillable.technology}
            </Link>
          ) : (
            <Link to="/skill-card" className="btn btn--primary btn--sm">
              Open Skill Card
            </Link>
          )}
        </div>
      </div>

      <div className="rp-bar" role="img" aria-label={`${confirmed} of ${total} claims confirmed`}>
        {report.claims.map((c) => (
          <span key={c.id} className={c.verdict === 'HOLDS_UP' ? 'is-ok' : c.verdict === 'NOT_SHOWN' ? 'is-goal' : undefined} />
        ))}
      </div>

      <div className="rp-table" style={{ '--cols': 'minmax(0, 1fr) 110px 110px 120px' }}>
        <div className="rp-row rp-row--head" aria-hidden="true">
          <span>Claim</span>
          <span className="rp-hide-sm">Claimed</span>
          <span className="rp-hide-sm">Assessed</span>
          <span />
        </div>
        {report.claims.map((c) => (
          <ClaimRow key={c.id} claim={c} />
        ))}
      </div>

      <p className="rp-muted">
        Confirmed claims on a technology we know show on your <Link to="/skill-card">Skill Card</Link>. A Drill always replaces them.
      </p>
    </>
  )
}

function ClaimRow({ claim: c }) {
  const verdict = VERDICT[c.verdict]
  return (
    <details className="rp-claim" open={c.verdict !== 'HOLDS_UP'}>
      <summary className="rp-row">
        <span className="rp-name">
          <strong>{c.technology ?? 'Other'}</strong>
          <span>“{c.label}”</span>
        </span>
        <span className="rp-mono rp-hide-sm">{c.claimedLevel ?? 'n/a'}</span>
        <span className={'rp-mono rp-hide-sm' + (verdict?.tone === 'goal' ? ' is-goal' : '')}>{c.assessedLevel}</span>
        <span className={'rp-verdict is-' + verdict?.tone}>{verdict?.label}</span>
      </summary>
      <div className="rp-why">
        {c.questions.map((q) => (
          <div key={q.id} className="stack" style={{ gap: 2 }}>
            <span className="rp-kicker">Asked</span>
            <p>{q.text}</p>
            <p className="rp-muted">{q.answer ? q.answer : 'Skipped'}</p>
          </div>
        ))}
        <p style={{ color: 'var(--text-2)' }}>{c.feedback}</p>
      </div>
    </details>
  )
}
