import { useEffect, useState } from 'react'
import { Link } from '../router.jsx'
import { LEVEL_STEPS } from '../constants/levels.js'
import { jobTrial, jobTrials } from '../data/mock.js'
import { BriefcaseIcon, ChevronRightIcon, TargetIcon } from '../components/Icons.jsx'
import TechLogo from '../components/TechLogo.jsx'
import Confetti from '../components/Confetti.jsx'
import Thinking from '../components/Thinking.jsx'

const STEP_MS = 900
const STEPS = ['Text received', 'Finding requirements', 'Comparing with your Skill Card']

const fitOf = (trial) => Math.round((trial.requirements.filter((r) => r.you >= r.req).length / trial.requirements.length) * 100)

// Job Trial (PDR-003): a mock screen, no backend yet. Paste or upload a job description, see the fit from the
// Skill Card first, then get the offer to assess the requirements the Skill Card does not cover.
export default function JobTrial() {
  const [view, setView] = useState('list') // list | new | reading | result
  const [trials, setTrials] = useState(jobTrials)
  const [current, setCurrent] = useState(null)
  const [step, setStep] = useState(0)

  // Simulates the AI reading the job description: one step per tick, then the result.
  useEffect(() => {
    if (view !== 'reading') return
    let s = 0
    const id = setInterval(() => {
      s += 1
      if (s < STEPS.length) setStep(s)
      else setView('result')
    }, STEP_MS)
    return () => clearInterval(id)
  }, [view])

  const check = (text) => {
    const title = text.trim().split('\n')[0].slice(0, 60)
    // ponytail: mock reuses the first trial's requirements; the real one comes from the backend.
    const trial = { ...jobTrials[0], id: `jt-${Date.now()}`, title, company: 'New job', date: 'Today' }
    setTrials([trial, ...trials])
    setCurrent(trial)
    setStep(0)
    setView('reading')
  }

  const open = (trial) => {
    setCurrent(trial)
    setView('result')
  }

  return (
    <div className={view === 'new' ? 'rp rp--narrow' : 'rp'}>
      {view !== 'reading' && <Back onClick={view === 'list' ? undefined : () => setView('list')}>{view === 'list' ? 'Home' : 'Job Trials'}</Back>}
      {view === 'list' && <List trials={trials} onNew={() => setView('new')} onOpen={open} />}
      {view === 'new' && <NewTrial onCheck={check} />}
      {view === 'reading' && (
        <Thinking
          title="Reading the job description"
          subtitle="About 10 seconds. Stay on this page."
          steps={STEPS.map((label, i) => ({
            label,
            state: i < step ? 'done' : i === step ? 'active' : 'todo',
            found: i === 1 ? current.requirements.map((r) => r.tech) : undefined,
          }))}
          onCancel={() => {
            setTrials(trials.filter((t) => t !== current))
            setView('new')
          }}
        />
      )}
      {view === 'result' && <Result trial={current} />}
    </div>
  )
}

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

function List({ trials, onNew, onOpen }) {
  return (
    <>
      <div className="rp-head">
        <div className="rp-title">
          <h1 className="h1">Job Trials</h1>
          <p className="rp-sub">Check your technical fit before you apply.</p>
        </div>
        <button type="button" className="btn btn--primary btn--sm" onClick={onNew}>
          Start a new Job Trial
        </button>
      </div>
      <ul className="rp-table" style={{ '--cols': 'minmax(0, 1fr) 120px 120px 24px' }}>
        <li className="rp-row rp-row--head" aria-hidden="true">
          <span>Job</span>
          <span className="rp-hide-sm">Date</span>
          <span>Fit</span>
          <span />
        </li>
        {trials.map((t) => {
          const fit = fitOf(t)
          return (
            <li key={t.id} className="rp-row rp-row--link">
              <button type="button" className="rp-open" onClick={() => onOpen(t)}>
                <span className="rp-icon">
                  <BriefcaseIcon />
                </span>
                <span className="rp-name">
                  <strong>{t.title}</strong>
                  <span>{t.company}</span>
                </span>
              </button>
              <span className="rp-muted rp-hide-sm">{t.date}</span>
              <span>
                <span className={'pill pill--sm ' + (fit >= 70 ? 'pill--ok' : 'pill--goal')}>{fit}% fit</span>
              </span>
              <span className="rp-chevron" aria-hidden="true">
                <ChevronRightIcon />
              </span>
            </li>
          )
        })}
      </ul>
    </>
  )
}

function NewTrial({ onCheck }) {
  const [mode, setMode] = useState('paste') // paste | upload
  const [text, setText] = useState(jobTrial.ad)
  const [fileName, setFileName] = useState(null)

  const pick = async (file) => {
    setFileName(file.name)
    // A PDF needs the backend to read it; the mock only reads plain text files.
    setText(file.type.startsWith('text/') ? await file.text() : file.name)
  }

  const ready = mode === 'paste' ? text.trim().length > 0 : !!fileName
  return (
    <>
      <div className="rp-title">
        <h1 className="h1">Add a job description</h1>
        <p className="rp-sub">We find the technical requirements and compare them with your Skill Card.</p>
      </div>
      <div className="rp-tabs" role="group" aria-label="How to add the job description">
        <button type="button" aria-pressed={mode === 'paste'} onClick={() => setMode('paste')}>
          Paste text
        </button>
        <button type="button" aria-pressed={mode === 'upload'} onClick={() => setMode('upload')}>
          Upload file
        </button>
      </div>
      {mode === 'paste' ? (
        <textarea className="textarea" rows={12} value={text} onChange={(e) => setText(e.target.value)} aria-label="Job description" />
      ) : (
        <label className="rp-drop">
          <span className="rp-icon">
            <BriefcaseIcon />
          </span>
          <span className="btn btn--primary btn--sm">Choose a file</span>
          <input type="file" accept=".pdf,.txt,application/pdf,text/plain" className="sr-only" onChange={(e) => e.target.files[0] && pick(e.target.files[0])} />
          {fileName ?? 'PDF or text file.'}
        </label>
      )}
      <div className="rp-footer">
        <span>Uses your Skill Card. No questions.</span>
        <button type="button" className="btn btn--primary btn--sm" disabled={!ready} onClick={() => onCheck(text)}>
          Check my fit
        </button>
      </div>
    </>
  )
}

function Result({ trial }) {
  const reqs = trial.requirements
  const met = reqs.filter((r) => r.you >= r.req).length
  const fit = fitOf(trial)
  const unknown = reqs.filter((r) => r.you === 0)
  return (
    <>
      <Confetti key={trial.id} id={`job-trial:${trial.id}`} big={fit >= 70} />
      <div className="rp-title" style={{ gap: 8 }}>
        <span className="rp-kicker">
          {trial.title} · {trial.company}
        </span>
        <h1 className="rp-headline">
          <span className={'rp-big ' + (fit >= 70 ? 'is-ok' : 'is-goal')}>{fit}%</span>
          technical fit
        </h1>
        <p className="rp-sub" style={{ fontSize: 14 }}>
          You meet {met} of {reqs.length} requirements. Source: your Skill Card.
        </p>
      </div>

      {unknown.length > 0 && (
        <section className="rp-offer" aria-label="Job-specific assessment">
          <span className="rp-icon">
            <TargetIcon />
          </span>
          <span className="rp-name">
            <strong>Assess the unknown requirements</strong>
            <span>
              {new Intl.ListFormat('en').format(unknown.map((r) => r.tech))}, at the level this job needs · about {unknown.length * 6} min
            </span>
          </span>
          <Link to="/goal" className="btn btn--primary btn--sm">
            Start assessment
          </Link>
        </section>
      )}

      <ul className="rp-table" style={{ '--cols': 'minmax(0, 1fr) 230px 110px 110px' }}>
        <li className="rp-row rp-row--head" aria-hidden="true">
          <span>Requirement</span>
          <span className="rp-hide-sm">You</span>
          <span className="rp-hide-sm">Needed</span>
          <span />
        </li>
        {reqs.map((r) => {
          const [label, tone] = r.you === 0 ? ['Unknown', 'pill--accent-soft'] : r.you >= r.req ? ['Met', 'pill--ok'] : [`${r.req - r.you} level gap`, 'pill--goal']
          return (
            <li key={r.tech} className="rp-row">
              <span className="cluster" style={{ gap: 10 }}>
                <TechLogo name={r.tech} size={18} />
                <strong style={{ fontSize: 14 }}>{r.tech}</strong>
              </span>
              <span className="rp-level rp-hide-sm">
                <span className="rp-level__bar" aria-hidden="true">
                  {LEVEL_STEPS.map((l, i) => (
                    <span key={l} className={[i < r.you && 'is-on', i === r.req - 1 && 'is-need'].filter(Boolean).join(' ') || undefined} />
                  ))}
                </span>
                <span className="rp-mono">{r.you ? LEVEL_STEPS[r.you - 1] : 'Not assessed'}</span>
              </span>
              <span className="rp-mono rp-hide-sm">{LEVEL_STEPS[r.req - 1]}</span>
              <span>
                <span className={'pill pill--sm ' + tone}>{label}</span>
              </span>
            </li>
          )
        })}
      </ul>
    </>
  )
}
