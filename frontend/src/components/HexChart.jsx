import { LEVELS } from '../data/mock.js'

// Skill Card hexagon: six skills, the current level as filled sectors, the Goal
// as a dashed orange outline. A skill that is not assessed is drawn grey across
// the whole sector, never as zero.

const CX = 150
const CY = 150
const R = 110 // radius of "Senior"

function point(i, r) {
  const a = ((-90 + 60 * i) * Math.PI) / 180
  return [CX + r * Math.cos(a), CY + r * Math.sin(a)]
}
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
const fmt = (p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)
const hexagon = (r) => [0, 1, 2, 3, 4, 5].map((i) => fmt(point(i, r))).join(' ')

function sector(i, r) {
  const v = point(i, r)
  const prev = point((i + 5) % 6, r)
  const next = point((i + 1) % 6, r)
  return [fmt([CX, CY]), fmt(mid(prev, v)), fmt(v), fmt(mid(v, next))].join(' ')
}

const LABELS = [
  { x: 150, y: 24, anchor: 'middle' },
  { x: 256, y: 90, anchor: 'start' },
  { x: 256, y: 216, anchor: 'start' },
  { x: 150, y: 284, anchor: 'middle' },
  { x: 44, y: 216, anchor: 'end' },
  { x: 44, y: 90, anchor: 'end' },
]

export default function HexChart({ skills, goalLevel, selected = -1, empty = false }) {
  const description = empty
    ? 'Empty Skill Card: six skills, none assessed yet'
    : skills
        .map((s) => `${s.name}: ${s.level ? LEVELS[s.level - 1] : 'not assessed'}`)
        .join('. ') + `. Goal: ${LEVELS[goalLevel - 1]} on all six.`

  return (
    <svg className="hex-chart" viewBox="-90 0 480 300" role="img" aria-label={description}>
      <polygon points={hexagon(R)} style={{ fill: empty ? 'var(--muted-bg)' : 'var(--chart-bg)', stroke: 'var(--chart-grid)' }} strokeWidth="1.5" />
      {[1, 2, 3].map((l) => (
        <polygon key={l} points={hexagon((R * l) / 4)} style={{ fill: 'none', stroke: empty ? 'var(--chart-grid)' : 'var(--chart-ring)' }} />
      ))}
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const p = point(i, R)
        return <line key={i} x1={CX} y1={CY} x2={p[0]} y2={p[1]} style={{ stroke: empty ? 'var(--chart-grid)' : 'var(--chart-ring)' }} />
      })}

      {!empty &&
        skills.map((s, i) => {
          const assessed = s.level > 0
          const on = selected === i
          return (
            <polygon
              key={s.name}
              points={sector(i, assessed ? (R * s.level) / 4 : R)}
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

      {!empty && (
        <polygon
          points={hexagon((R * goalLevel) / 4)}
          style={{ fill: 'none', stroke: 'var(--goal)' }}
          strokeWidth="2.5"
          strokeDasharray="7 5"
        />
      )}

      {skills.map((s, i) => (
        <text
          key={s.name}
          x={LABELS[i].x}
          y={LABELS[i].y}
          textAnchor={LABELS[i].anchor}
          fontFamily="Inter, sans-serif"
          fontSize="15"
          fontWeight="600"
          style={{ fill: !empty && s.level > 0 ? 'var(--text)' : 'var(--chart-label-muted)' }}
        >
          {s.short}
        </text>
      ))}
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
