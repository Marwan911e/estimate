// Inline stroke icons. They take the text color (currentColor), so they follow the theme.

const base = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
}

export function LogoMark({ size = 26 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 26 26" aria-hidden="true">
      <polygon points="13,2 23,7.5 23,18.5 13,24 3,18.5 3,7.5" style={{ fill: 'none', stroke: 'var(--accent-border)' }} strokeWidth="2.2" />
      <polygon points="13,8.5 17.5,11 17.5,15.5 13,18 8.5,15.5 8.5,11" style={{ fill: 'var(--accent)' }} />
    </svg>
  )
}

export const HexIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" {...base}>
    <polygon points="12,3 20,7.5 20,16.5 12,21 4,16.5 4,7.5" />
  </svg>
)

export const TargetIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" {...base}>
    <circle cx="12" cy="12" r="8" />
    <circle cx="12" cy="12" r="3" />
  </svg>
)

export const DocIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" {...base}>
    <path d="M7 3h7l4 4v14H7z" />
    <path d="M14 3v4h4" />
    <line x1="10" y1="12" x2="15" y2="12" />
    <line x1="10" y1="16" x2="15" y2="16" />
  </svg>
)

export const BriefcaseIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" {...base}>
    <rect x="3.5" y="8" width="17" height="11" rx="2" />
    <path d="M9 8V6a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
  </svg>
)

export const MoonIcon = () => (
  <svg width="18" height="18" viewBox="0 0 20 20" {...base}>
    <path d="M16.5 12.5A7 7 0 0 1 7.5 3.5a7 7 0 1 0 9 9z" />
  </svg>
)

export const SunIcon = () => (
  <svg width="18" height="18" viewBox="0 0 20 20" {...base}>
    <circle cx="10" cy="10" r="3.5" />
    <line x1="10" y1="1.5" x2="10" y2="3.5" />
    <line x1="10" y1="16.5" x2="10" y2="18.5" />
    <line x1="1.5" y1="10" x2="3.5" y2="10" />
    <line x1="16.5" y1="10" x2="18.5" y2="10" />
    <line x1="4" y1="4" x2="5.4" y2="5.4" />
    <line x1="14.6" y1="14.6" x2="16" y2="16" />
    <line x1="4" y1="16" x2="5.4" y2="14.6" />
    <line x1="14.6" y1="5.4" x2="16" y2="4" />
  </svg>
)

export const CloseIcon = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" {...base} strokeWidth="2">
    <line x1="5" y1="5" x2="15" y2="15" />
    <line x1="15" y1="5" x2="5" y2="15" />
  </svg>
)

export const TrendIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" {...base} strokeWidth="1.6">
    <path d="M2 12 L6 8 L9 10 L14 4" />
    <path d="M10 4 H14 V8" />
  </svg>
)

export const MicIcon = () => (
  <svg width="28" height="28" viewBox="0 0 28 28" {...base} strokeWidth="2">
    <rect x="10" y="3" width="8" height="14" rx="4" />
    <path d="M6 13 a8 8 0 0 0 16 0" />
    <line x1="14" y1="21" x2="14" y2="25" />
  </svg>
)

export const GoalHexIcon = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 22 22" aria-hidden="true">
    <polygon points="11,2 19,6.5 19,15.5 11,20 3,15.5 3,6.5" style={{ fill: 'none', stroke: 'var(--goal)' }} strokeWidth="2" strokeDasharray="3 2" />
  </svg>
)

export function ChatIcon({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...base}>
      <path d="M4 5h16v11H9l-5 4z" />
      <path d="M8 9.5h8M8 12.5h5" />
    </svg>
  )
}
