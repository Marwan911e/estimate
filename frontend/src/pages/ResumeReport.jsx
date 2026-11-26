import { useEffect, useRef, useState } from 'react'
import { Link } from '../router.jsx'
import { createReport, deleteReport, extractCv, getReport, listReports, retryReport, sendReportAnswers } from '../api/client.js'

const POLL_MS = 2000
// A dropped connection while polling is not a failed evaluation: it keeps running on the server. Retry a few times.
const MAX_NETWORK_MISSES = 5
const MAX_ANSWER_CHARS = 1000

const VERDICT = {
  HOLDS_UP: { label: '✓ Holds up', className: 'pill pill--sm pill--accent-soft' },
  PARTLY: { label: '~ Partly', className: 'pill pill--sm pill--neutral' },
  NOT_SHOWN: { label: '✗ Not shown', className: 'pill pill--sm pill--goal' },
}

// The Resume Report (PDR-004): upload a CV (or paste its text), check the text that will be sent, answer two
// questions about every technical claim, and see which claims hold up. A claim that holds up on a catalog
// technology also shows on the Skill Card. The CV text and the report are stored with the account and can be
// deleted here at any time.
export default function ResumeReport() {
  const [step, setStep] = useState('start') // start | confirm | answer | result
  const [reports, setReports] = useState([])
  const [text, setText] = useState('')
  const [report, setReport] = useState(null)
  const [answers, setAnswers] = useState({})
  const [busy, setBusy] = useState(null) // message while something runs
  const [error, setError] = useState(null)
  const stopped = useRef(false)
  const timer = useRef(null)
  const misses = useRef(0)

  const refresh = () => listReports().then(setReports).catch(() => {})

  useEffect(() => {
    stopped.current = false
    refresh()
    return () => {
      stopped.current = true
      clearTimeout(timer.current)
    }
  }, [])

  const run = async (message, action) => {
    setBusy(message)
    setError(null)
    try {
      await action()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(null)
    }
  }

  const upload = (file) =>
    run('Reading your PDF…', async () => {
      const cv = await extractCv(file)
      setText(cv.text)
      setStep('confirm')
    })

  const findSkills = () =>
    run('Finding the skills in your CV… this takes about half a minute.', async () => {
      const created = await createReport(text)
      setReport(created)
      setAnswers({})
      setStep('answer')
      refresh()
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
    run('Sending your answers…', async () => {
      const list = report.claims.flatMap((c) => c.questions.map((q) => ({ questionId: q.id, answer: answers[q.id] ?? '' })))
      const r = await sendReportAnswers(report.id, list)
      setReport(r)
      setStep('result')
      poll(r.id)
    })

  const open = (id) =>
    run('Opening the report…', async () => {
      const r = await getReport(id)
      setReport(r)
      setAnswers({})
      setStep(r.status === 'AWAITING_ANSWERS' ? 'answer' : 'result')
      if (r.status === 'EVALUATING') poll(r.id)
    })

  const retry = () =>
    run('Starting the evaluation again…', async () => {
      const r = await retryReport(report.id)
      setReport(r)
      poll(r.id)
    })

  const remove = (id) =>
    run('Deleting…', async () => {
      await deleteReport(id)
      if (report?.id === id) {
        setReport(null)
        setStep('start')
      }
      refresh()
    })

  return (
    <>
      <div className="stack stack--xs">
        <h1 className="h1">Resume Report</h1>
        <p className="lead">We ask about the technical skills your resume claims and show which claims hold up in an interview.</p>
      </div>

      {error && (
        <p className="callout callout--goal" role="alert">
          {error}
        </p>
      )}
      {busy && (
        <p className="callout callout--muted" role="status" aria-live="polite">
          {busy}
        </p>
      )}

      {step === 'start' && <Start reports={reports} busy={!!busy} onFile={upload} onPaste={() => setStep('confirm')} onOpen={open} onDelete={remove} />}
      {step === 'confirm' && (
        <Confirm text={text} setText={setText} busy={!!busy} onBack={() => setStep('start')} onContinue={findSkills} />
      )}
      {step === 'answer' && report && (
        <Answer report={report} answers={answers} setAnswers={setAnswers} busy={!!busy} onSend={send} />
      )}
      {step === 'result' && report && <Result report={report} busy={!!busy} onRetry={retry} onDelete={() => remove(report.id)} onNew={() => setStep('start')} />}
    </>
  )
}

function Start({ reports, busy, onFile, onPaste, onOpen, onDelete }) {
  return (
    <div className="row">
      <section className="col-main stack">
        <div className="card stack">
          <h2 className="h3">1. Add your CV</h2>
          <p className="small">
            Your CV is sent to the AI provider and stored with your account, so you can see the report again. You can delete it
            any time. Only PDF files up to 2 MB are read, and the file itself is never saved.
          </p>
          <label className="btn btn--primary" style={{ alignSelf: 'flex-start' }}>
            Choose a PDF
            <input
              type="file"
              accept="application/pdf"
              hidden
              disabled={busy}
              onChange={(e) => e.target.files[0] && onFile(e.target.files[0])}
            />
          </label>
          <div>
            <button type="button" className="btn btn--secondary btn--sm" disabled={busy} onClick={onPaste}>
              Paste text instead
            </button>
          </div>
        </div>
      </section>

      <aside className="col-side stack">
        <section className="card stack stack--sm">
          <h2 className="h3">Your reports</h2>
          {reports.length === 0 && <p className="muted small">No reports yet.</p>}
          <ul className="stack stack--sm">
            {reports.map((r) => (
              <li key={r.id} className="spread">
                <button type="button" className="btn btn--secondary btn--sm" disabled={busy} onClick={() => onOpen(r.id)}>
                  {new Date(r.createdAt).toLocaleDateString()} · {r.status === 'DONE' ? `${r.holdsUp} of ${r.claims} hold up` : r.status.toLowerCase().replace('_', ' ')}
                </button>
                <button type="button" className="btn btn--secondary btn--sm" disabled={busy} onClick={() => onDelete(r.id)} aria-label="Delete this report">
                  Delete
                </button>
              </li>
            ))}
          </ul>
        </section>
      </aside>
    </div>
  )
}

// The text is shown before it is sent (PDR-004): hidden text in the PDF becomes visible here, and the user
// can edit or remove anything, for example contact details, before it leaves the app.
function Confirm({ text, setText, busy, onBack, onContinue }) {
  return (
    <section className="card stack">
      <h2 className="h3">2. Check the text</h2>
      <p className="small">This is the text that will be sent to the AI. Edit it or paste your CV here. Between 100 and 20,000 characters.</p>
      <textarea
        className="textarea"
        rows={16}
        value={text}
        maxLength={20000}
        onChange={(e) => setText(e.target.value)}
        aria-label="CV text"
      />
      <div className="cluster">
        <button type="button" className="btn btn--primary" disabled={busy || text.trim().length < 100} onClick={onContinue}>
          Find my skills
        </button>
        <button type="button" className="btn btn--secondary" disabled={busy} onClick={onBack}>
          Back
        </button>
      </div>
    </section>
  )
}

function Answer({ report, answers, setAnswers, busy, onSend }) {
  const total = report.claims.reduce((n, c) => n + c.questions.length, 0)
  const answered = Object.values(answers).filter((a) => a.trim()).length
  return (
    <section className="stack">
      <h2 className="h3">3. Answer questions about your claims</h2>
      <p className="small">
        {report.claims.length} claims, {total} questions. Answer in 2 to 4 sentences. You can skip a question, but a claim you do not
        answer cannot hold up. {answered} of {total} answered.
      </p>
      {report.claims.map((c) => (
        <div key={c.id} className="card stack stack--sm">
          <strong>“{c.label}”</strong>
          {c.claimedLevel && <span className="small">Your CV suggests: {c.claimedLevel}</span>}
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
        </div>
      ))}
      <div>
        <button type="button" className="btn btn--primary" disabled={busy} onClick={onSend}>
          Send my answers
        </button>
      </div>
    </section>
  )
}

function Result({ report, busy, onRetry, onDelete, onNew }) {
  if (report.status === 'EVALUATING') {
    return (
      <section className="card stack" aria-live="polite">
        <h2 className="h2">Evaluating your answers…</h2>
        <p className="muted">A separate evaluator judges each claim from your answers only. This takes a few seconds.</p>
      </section>
    )
  }
  if (report.status === 'FAILED') {
    return (
      <section className="stack" role="alert">
        <p className="callout callout--goal">The evaluation could not be finished: {report.error ?? 'unknown error'}</p>
        <div className="cluster">
          <button type="button" className="btn btn--primary" disabled={busy} onClick={onRetry}>
            Try again
          </button>
          <button type="button" className="btn btn--secondary" disabled={busy} onClick={onDelete}>
            Delete this report
          </button>
        </div>
      </section>
    )
  }
  const holds = report.claims.filter((c) => c.verdict === 'HOLDS_UP')
  const notYet = report.claims.filter((c) => c.verdict !== 'HOLDS_UP')
  const drillable = notYet.find((c) => c.technology)
  return (
    <div className="row">
      <section className="col-main stack">
        <h2 className="h1" style={{ fontSize: 30 }}>
          <span className="accent-text">
            {holds.length} of {report.claims.length}
          </span>{' '}
          claims hold up
        </h2>
        <div className="stack stack--sm">
          {report.claims.map((c) => (
            <div key={c.id} className="claim is-open">
              <div className="claim__btn">
                <span className="spread" style={{ width: '100%', alignItems: 'center' }}>
                  <span className="small" style={{ fontWeight: 600, color: 'var(--text-2)' }}>
                    {c.technology ?? 'Other'}
                  </span>
                  <span className={VERDICT[c.verdict]?.className}>{VERDICT[c.verdict]?.label}</span>
                </span>
                <span className="claim__quote">“{c.label}”</span>
                <span className="small">
                  Claimed <strong style={{ color: 'var(--text-2)' }}>{c.claimedLevel ?? 'n/a'}</strong> · Answers show{' '}
                  <strong style={{ color: 'var(--text)' }}>{c.assessedLevel}</strong>
                </span>
              </div>
              <div className="claim__detail">
                <span style={{ color: 'var(--text-2)' }}>{c.feedback}</span>
                {c.questions.map((q) => (
                  <span key={q.id} className="small">
                    <strong>{q.text}</strong> {q.answer ? q.answer : <em>(skipped)</em>}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <aside className="col-side stack">
        <section className="card stack">
          <h2 className="h3">Before your next interview</h2>
          {notYet.length === 0 ? (
            <p className="muted">Every claim held up. Nice.</p>
          ) : (
            <p className="muted">{notYet.length} claims did not hold up yet. Study them, or soften the wording on your resume.</p>
          )}
          {drillable && (
            <Link to="/goal" className="btn btn--primary btn--block">
              Drill {drillable.technology}
            </Link>
          )}
        </section>
        <section className="card stack stack--sm">
          <h2 className="h3">Skill Card</h2>
          <p className="muted">Claims that hold up on a technology we know are on your Skill Card, marked as coming from this report. A Drill always replaces them.</p>
          <Link to="/skill-card" className="btn btn--secondary btn--block">
            Open Skill Card
          </Link>
        </section>
        <section className="card stack stack--sm">
          <button type="button" className="btn btn--secondary btn--block" disabled={busy} onClick={onNew}>
            New report
          </button>
          <button type="button" className="btn btn--secondary btn--block" disabled={busy} onClick={onDelete}>
            Delete this report and my CV
          </button>
        </section>
      </aside>
    </div>
  )
}
