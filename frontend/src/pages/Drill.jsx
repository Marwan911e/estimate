import { useState } from 'react'
import { useRouter } from '../router.jsx'
import { MicIcon, TrendIcon } from '../components/Icons.jsx'
import { drill } from '../data/mock.js'

const LETTERS = ['A', 'B', 'C', 'D']

export default function Drill() {
  const { navigate } = useRouter()
  const [index, setIndex] = useState(0)
  const [choice, setChoice] = useState(null)
  const [text, setText] = useState('')
  const [passed, setPassed] = useState(false)
  const [mode, setMode] = useState('written')

  const total = drill.questions.length
  const q = drill.questions[index]
  const isLast = index === total - 1
  const isChoice = q.type === 'choice'
  const minutesLeft = Math.max(2, (total - index - 1) * 2)

  const next = () => {
    // Prototype: answers are not sent anywhere. The real app POSTs each answer
    // and the backend returns the next question.
    if (isLast) {
      navigate('/result')
      return
    }
    setIndex(index + 1)
    setChoice(null)
    setText('')
    setPassed(false)
    setMode('written')
    window.scrollTo(0, 0)
  }

  return (
    <>
      <div className="stack stack--sm">
        <div className="spread mono" style={{ fontSize: 14 }}>
          <span>
            Question <strong>{index + 1}</strong> / {total} · Technology: {drill.technology}
          </span>
          <span className="small">about {minutesLeft} min left</span>
        </div>
        <div className="progress" role="progressbar" aria-label="Drill progress" aria-valuemin={0} aria-valuemax={total} aria-valuenow={index + 1}>
          <span style={{ width: `${((index + 1) / total) * 100}%` }} />
        </div>
      </div>

      <section className="card" style={{ gap: 20 }}>
        <div className="cluster">
          <span className="tag">Skill: {drill.skill}</span>
          <span className="tag">Level: {q.level}</span>
          <span className="tag">{isChoice ? 'Multiple choice' : 'Written answer'}</span>
        </div>
        <p className="small cluster">
          <TrendIcon />
          {q.adaptive}
        </p>
        <h1 className="h2" style={{ fontSize: 24, lineHeight: 1.3 }}>
          {q.text}
        </h1>
        <p className="callout callout--accent">
          <strong>Expected depth:</strong> {q.depth}
        </p>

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
                <span className="small">Graded against what {q.level} means for React. Spelling doesn’t count.</span>
              </div>
            ) : (
              <div className="voice-box">
                <button type="button" className="record-btn" aria-label="Start recording">
                  <MicIcon />
                </button>
                Tap to record. We transcribe it and grade it like a written answer.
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
            <textarea id="drill-partial" className="textarea" rows={2} />
          </div>
        )}
      </section>

      <div className="drill-actions">
        <button type="button" className="btn btn--secondary" onClick={() => setPassed(!passed)}>
          {passed ? 'Undo Pass' : <>Pass<span className="hide-mobile">&nbsp;· Not familiar with this</span></>}
        </button>
        <button type="button" className="btn btn--primary" onClick={next}>
          {isLast ? 'Finish and see result' : 'Next question'}
        </button>
      </div>
    </>
  )
}
