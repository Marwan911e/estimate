import { HexIcon } from './Icons.jsx'
import TechLogo from './TechLogo.jsx'

// The "thinking" loader used while the AI generates questions, grades a Drill,
// or reads a resume or job description.
// steps: [{ label, state: 'done' | 'active' | 'todo', found?: ['React', ...] }]
export default function Thinking({ title, subtitle, steps = [], onCancel, cancelLabel = 'Cancel' }) {
  return (
    <div className="thinking" role="status" aria-live="polite">
      <div className="thinking__pulse" aria-hidden="true">
        <HexIcon />
      </div>
      <div className="thinking__dots" aria-hidden="true">
        <span /> <span /> <span />
      </div>
      <div className="thinking__text">
        <h1 className="h2">{title}</h1>
        {subtitle && <p className="muted">{subtitle}</p>}
      </div>
      {steps.length > 0 && (
        <ol className="thinking__steps">
          {steps.map((s) => (
            <li key={s.label} className={`thinking__step is-${s.state}`}>
              <span className="thinking__marker" aria-hidden="true" />
              <span>{s.label}</span>
              {s.state === 'active' && s.found?.length > 0 && (
                <span className="thinking__found">
                  {s.found.map((t) => (
                    <span key={t} className="chip chip--static">
                      <TechLogo name={t} size={13} /> {t}
                    </span>
                  ))}
                </span>
              )}
            </li>
          ))}
        </ol>
      )}
      {onCancel && (
        <button type="button" className="btn btn--secondary" onClick={onCancel}>
          {cancelLabel}
        </button>
      )}
    </div>
  )
}
