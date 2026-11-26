import { LOGOS, MONO } from './techIcons.js'

export default function TechLogo({ name, size = 18 }) {
  const icon = LOGOS[name]
  if (!icon) {
    return (
      <span className="tech-logo tech-logo--mono" style={{ width: size, height: size, fontSize: size * 0.45 }} aria-hidden="true">
        {name.replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase()}
      </span>
    )
  }
  return (
    <svg className="tech-logo" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"
      fill={MONO.has(name) ? 'currentColor' : `#${icon.hex}`}>
      <path d={icon.path} />
    </svg>
  )
}
