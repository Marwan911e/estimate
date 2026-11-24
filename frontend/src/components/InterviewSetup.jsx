import { useEffect, useMemo, useState } from 'react'
import { getInterviewTopics } from '../api/client.js'

const QUESTION_COUNTS = [4, 6, 8, 10]
const MAX_TOPICS = 5
const MAX_TOPIC_CHARS = 40

const keyOf = (text) => text.trim().replace(/\s+/g, ' ').toLowerCase()

// Up to 3 catalog topics that look like what was typed, for "Did you mean …?".
function suggestionsFor(text, allTopics) {
  const key = keyOf(text)
  if (key.length < 2) return []
  return allTopics
    .filter((t) => [t.name, ...t.aliases].some((n) => n.toLowerCase().includes(key) || key.includes(n.toLowerCase())))
    .slice(0, 3)
    .map((t) => t.name)
}

// The setup step: choose what the interview assesses before it starts.
// Topics come from the backend catalog; typed topics must match a name or alias in it.
export default function InterviewSetup({ initial, error, onStart }) {
  const [mode, setMode] = useState(initial.topics.length ? 'topics' : 'discover')
  const [topics, setTopics] = useState(initial.topics)
  const [count, setCount] = useState(initial.questionCount)
  const [custom, setCustom] = useState('')
  const [customError, setCustomError] = useState(null)
  const [didYouMean, setDidYouMean] = useState([])
  const [areas, setAreas] = useState(null)
  const [loadError, setLoadError] = useState(null)

  useEffect(() => {
    getInterviewTopics()
      .then(setAreas)
      .catch((e) => setLoadError(e.message))
  }, [])

  const allTopics = useMemo(() => (areas ?? []).flatMap((a) => a.topics), [areas])
  // Lower-case name or alias → catalog name
  const lookup = useMemo(() => {
    const map = new Map()
    for (const t of allTopics) for (const n of [t.name, ...t.aliases]) map.set(keyOf(n), t.name)
    return map
  }, [allTopics])

  const limit = Math.min(MAX_TOPICS, count)
  const has = (t) => topics.includes(t)
  const full = topics.length >= limit

  const toggle = (t) => {
    if (has(t)) setTopics(topics.filter((x) => x !== t))
    else if (!full) setTopics([...topics, t])
  }

  const addTopic = (name) => {
    if (has(name)) {
      setCustomError(`“${name}” is already chosen.`)
      return
    }
    if (full) {
      setCustomError(`You can choose at most ${limit} topics.`)
      return
    }
    setTopics([...topics, name])
    setCustom('')
    setCustomError(null)
    setDidYouMean([])
  }

  const addCustom = (e) => {
    e.preventDefault()
    const typed = custom.trim()
    if (!typed) return
    const name = lookup.get(keyOf(typed))
    if (name) {
      addTopic(name)
      return
    }
    // Not a topic we can assess: show an error and ask again.
    const similar = suggestionsFor(typed, allTopics)
    setDidYouMean(similar)
    setCustomError(
      `“${typed}” is not a topic we can assess. ${similar.length ? 'Did you mean:' : 'Choose one from the list, for example Kafka, Go or AWS.'}`,
    )
  }

  const chosen = mode === 'topics' ? topics : []
  const canStart = mode === 'discover' || topics.length > 0
  const featuredAreas = (areas ?? []).map((a) => ({ ...a, topics: a.topics.filter((t) => t.featured) })).filter((a) => a.topics.length)
  const featuredNames = new Set(featuredAreas.flatMap((a) => a.topics.map((t) => t.name)))
  const otherChosen = topics.filter((t) => !featuredNames.has(t))

  return (
    <section className="card card--roomy stack" style={{ maxWidth: 760, margin: '0 auto' }}>
      <div className="stack stack--xs">
        <p className="kicker kicker--caps">Live AI interview · Qwen2.5</p>
        <h1 className="h1">What should be assessed?</h1>
      </div>

      <div className="choice-grid">
        <button type="button" className="choice-card" aria-pressed={mode === 'topics'} onClick={() => setMode('topics')}>
          <span className="choice-card__title">Choose topics</span>
          <span className="small">Pick up to {MAX_TOPICS} technologies or skills, or type one from our list.</span>
        </button>
        <button type="button" className="choice-card" aria-pressed={mode === 'discover'} onClick={() => setMode('discover')}>
          <span className="choice-card__title">Find my area</span>
          <span className="small">Mixed questions on Backend, Frontend and DevOps first, then deeper in your strongest area.</span>
        </button>
      </div>

      {mode === 'topics' && (
        <div className="stack">
          {!areas && !loadError && <p className="small">Loading topics…</p>}
          {loadError && (
            <p className="callout callout--goal" role="alert">
              Could not load the topics: {loadError}
            </p>
          )}

          {featuredAreas.map((g) => (
            <div key={g.area} className="stack stack--xs">
              <h2 className="label">{g.area}</h2>
              <div className="cluster" style={{ gap: 8 }}>
                {g.topics.map(({ name }) => (
                  <button key={name} type="button" className="chip" aria-pressed={has(name)} disabled={!has(name) && full} onClick={() => toggle(name)}>
                    {has(name) ? '✓ ' : ''}
                    {name}
                  </button>
                ))}
              </div>
            </div>
          ))}

          {areas && (
            <form className="stack stack--xs" onSubmit={addCustom}>
              <label className="label" htmlFor="custom-topic">
                Your own topic
              </label>
              <div className="cluster" style={{ gap: 8, flexWrap: 'nowrap' }}>
                <input
                  id="custom-topic"
                  className="input"
                  list="topic-catalog"
                  placeholder="e.g. Kafka, Go, AWS, Android"
                  maxLength={MAX_TOPIC_CHARS}
                  value={custom}
                  aria-invalid={customError ? 'true' : undefined}
                  onChange={(e) => {
                    setCustom(e.target.value)
                    setCustomError(null)
                    setDidYouMean([])
                  }}
                />
                <datalist id="topic-catalog">
                  {allTopics.map((t) => (
                    <option key={t.name} value={t.name} />
                  ))}
                </datalist>
                <button type="submit" className="btn btn--secondary" disabled={!custom.trim()}>
                  Add
                </button>
              </div>
              {customError && (
                <div className="callout callout--goal stack stack--xs" role="alert">
                  <span>{customError}</span>
                  {didYouMean.length > 0 && (
                    <div className="cluster" style={{ gap: 8 }}>
                      {didYouMean.map((name) => (
                        <button key={name} type="button" className="chip" onClick={() => addTopic(name)}>
                          + {name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
              {otherChosen.length > 0 && (
                <div className="cluster" style={{ gap: 8 }}>
                  {otherChosen.map((t) => (
                    <button key={t} type="button" className="chip" aria-pressed="true" onClick={() => toggle(t)} aria-label={`Remove ${t}`}>
                      ✓ {t} ✕
                    </button>
                  ))}
                </div>
              )}
            </form>
          )}

          <p className="small">{topics.length === 0 ? 'No topics chosen yet.' : `Chosen: ${topics.join(', ')}`}</p>
        </div>
      )}

      <div className="stack stack--xs">
        <h2 className="label">Number of questions</h2>
        <div className="segmented">
          {QUESTION_COUNTS.map((n) => (
            <button key={n} type="button" aria-pressed={n === count} disabled={mode === 'topics' && topics.length > n} onClick={() => setCount(n)}>
              {n}
            </button>
          ))}
        </div>
        <span className="small">About {count * 2} minutes. You can skip a question or go back during the interview.</span>
      </div>

      <p className="small">Answers are sent to the FH Dortmund AI server to be evaluated. They are not saved.</p>

      {error && (
        <p className="callout callout--goal" role="alert">
          {error}
        </p>
      )}

      <button type="button" className="btn btn--primary" disabled={!canStart} onClick={() => onStart({ topics: chosen, questionCount: count })}>
        {canStart ? 'Start interview' : 'Choose at least one topic'}
      </button>
    </section>
  )
}
