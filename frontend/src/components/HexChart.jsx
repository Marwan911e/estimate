import { LEVELS } from '../data/mock.js'

// Skill Card radar: one sector per skill (six by default), the current level as filled
// sectors, the Goal as a dashed orange outline. A skill that is not assessed is drawn
// grey across the whole sector, never as zero. Levels run 1..4 (fractions allowed).

const CX = 150
const CY = 150
const R = 110 // radius of "Senior"

function point(i, r, n = 6) {
  const a = ((-90 + (360 / n) * i) * Math.PI) / 180
  return [CX + r * Math.cos(a), CY + r * Math.sin(a)]
}
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
const fmt = (p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)
const indexes = (n) => Array.from({ length: n }, (_, i) => i)
const order = (n, last) => [...indexes(n).filter((i) => i !== last), ...(last >= 0 && last < n ? [last] : [])]
const hexagon = (r, n) => indexes(n).map((i) => fmt(point(i, r, n))).join(' ')

function sector(i, r, n) {
  const v = point(i, r, n)
  const prev = point((i + n - 1) % n, r, n)
  const next = point((i + 1) % n, r, n)
  return [fmt([CX, CY]), fmt(mid(prev, v)), fmt(v), fmt(mid(v, next))].join(' ')
}

function label(i, n) {
  const [x, y] = point(i, R + 22, n) // room for the hovered shape and the scaled point
  const side = Math.abs(x - CX) < 1 ? 0 : Math.sign(x - CX)
  return { x, y: y + (side ? 5 : y < CY ? -2 : 12), anchor: ['end', 'middle', 'start'][side + 1] }
}

const levelName = (s) => (s.level ? (s.label ?? LEVELS[s.level - 1]) : 'not assessed')

// Optional: s.label and goalLabel name the level in words when level/goalLevel are fractions.
// Optional onSelect(i): each skill becomes a focusable button (its whole sector), selected on click, Enter or Space.
// Optional hovered + onHover(i, -1 to clear): mouse hover and keyboard focus report the skill, and the hovered
// sector grows from the centre, so a linked list and details card can preview it. Without onHover, focus selects. Without goalLevel there is no Goal outline.
export default function HexChart({ skills, goalLevel, goalLabel, selected = -1, hovered = -1, empty = false, onSelect, onHover }) {
  const n = skills.length
  const hasGoal = goalLevel > 0
  const description = empty
    ? `Empty Skill Card: ${n} skills, none assessed yet`
    : skills.map((s) => `${s.name}: ${levelName(s)}`).join('. ') +
      (hasGoal ? `. Goal: ${goalLabel ?? LEVELS[goalLevel - 1]} on all.` : '.')

  return (
    <svg
      className={`hex-chart${onSelect ? ' hex-chart--interactive' : ''}`}
      viewBox="-90 0 480 300"
      role={onSelect ? 'group' : 'img'}
      aria-label={description}
    >
      <polygon points={hexagon(R, n)} style={{ fill: empty ? 'var(--muted-bg)' : 'var(--chart-bg)', stroke: 'var(--chart-grid)' }} strokeWidth="1.5" />
      {[1, 2, 3].map((l) => (
        <polygon key={l} points={hexagon((R * l) / 4, n)} style={{ fill: 'none', stroke: empty ? 'var(--chart-grid)' : 'var(--chart-ring)' }} />
      ))}
      {indexes(n).map((i) => {
        const p = point(i, R, n)
        return <line key={i} x1={CX} y1={CY} x2={p[0]} y2={p[1]} style={{ stroke: empty ? 'var(--chart-grid)' : 'var(--chart-ring)' }} />
      })}

      {!empty &&
        // the hovered sector is drawn last, so it grows over its neighbours
        order(n, hovered).map((i) => {
          const s = skills[i]
          const assessed = s.level > 0
          const on = selected === i || hovered === i
          return (
            <polygon
              key={s.name}
              className={`hex-chart__sector${hovered === i ? ' is-hot' : ''}`}
              points={sector(i, assessed ? (R * s.level) / 4 : R, n)}
              style={{
                fill: assessed ? 'var(--accent)' : 'var(--chart-empty)',
                fillOpacity: assessed ? (on ? 1 : 0.82) : on ? 0.95 : 0.6,
                stroke: on ? 'var(--text)' : assessed ? 'var(--accent-border)' : 'var(--chart-empty-line)',
              }}
              strokeWidth="1.5"
              strokeDasharray={assessed ? undefined : '3 3'}
            />
          )
        })}

      {!empty && hasGoal && (
        <polygon
          points={hexagon((R * goalLevel) / 4, n)}
          style={{ fill: 'none', stroke: 'var(--goal)' }}
          strokeWidth="2.5"
          strokeDasharray="7 5"
        />
      )}

      {skills.map((s, i) => {
        const l = label(i, n)
        return (
          <text
            key={s.name}
            className={`hex-chart__label${hovered === i ? ' is-hot' : ''}${selected === i ? ' is-selected' : ''}`}
            x={l.x}
            y={l.y}
            textAnchor={l.anchor}
            data-anchor={l.anchor === 'middle' ? (l.y < CY ? 'top' : 'bottom') : l.anchor}
            fontFamily="Inter, sans-serif"
            fontSize="13"
            fontWeight="500"
            style={{ fill: !empty && s.level > 0 ? 'var(--text)' : 'var(--chart-label-muted)' }}
          >
            {s.short}
          </text>
        )
      })}

      {onSelect &&
        skills.map((s, i) => {
          const [x, y] = point(i, s.level > 0 && !empty ? (R * s.level) / 4 : R, n)
          return (
            <g
              key={s.name}
              className={`hex-chart__hit${selected === i ? ' is-selected' : ''}${hovered === i ? ' is-hot' : ''}`}
              role="button"
              tabIndex={0}
              aria-pressed={selected === i}
              aria-label={`${s.name}: ${empty ? 'not assessed' : levelName(s)}`}
              onClick={() => onSelect(i)}
              onFocus={() => (onHover ? onHover(i) : onSelect(i))}
              onBlur={() => onHover?.(-1)}
              onPointerEnter={(e) => e.pointerType === 'mouse' && onHover?.(i)}
              onPointerLeave={() => onHover?.(-1)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  onSelect(i)
                }
              }}
            >
              <polygon className="hex-chart__area" points={sector(i, R, n)} />
              <circle className="hex-chart__dot" cx={x} cy={y} r="6" />
            </g>
          )
        })}
    </svg>
  )
}

export function HexLegend() {
  return (
    <div className="legend">
      <span>
        <i className="sw-current" aria-hidden="true" />
        Current level
      </span>
      <span>
        <i className="sw-goal" aria-hidden="true" />
        Goal
      </span>
      <span>
        <i className="sw-empty" aria-hidden="true" />
        Not assessed yet (not zero)
      </span>
    </div>
  )
}
