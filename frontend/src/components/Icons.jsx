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

export const EyeIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" {...base}>
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
)

export const EyeOffIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" {...base}>
    <path d="M10.6 5.1A9.8 9.8 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-2.7 3.6M6.6 6.6C3.7 8.4 2 12 2 12s3.6 7 10 7a9.6 9.6 0 0 0 5.4-1.6" />
    <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    <line x1="3" y1="3" x2="21" y2="21" />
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

// Shell navigation and small inline arrows (lucide-style, 24px grid).
const icon = (size, children) => (
  <svg width={size} height={size} viewBox="0 0 24 24" {...base}>
    {children}
  </svg>
)

export const HomeIcon = ({ size = 18 }) =>
  icon(size, <><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V21h14V9.5" /><path d="M10 21v-6h4v6" /></>)

export const HistoryIcon = ({ size = 18 }) =>
  icon(size, <><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /><path d="M12 7v5l3 2" /></>)

export const UserIcon = ({ size = 18 }) =>
  icon(size, <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>)

export const LogOutIcon = ({ size = 16 }) =>
  icon(size, <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="m16 17 5-5-5-5" /><path d="M21 12H9" /></>)

export const ClockIcon = ({ size = 13 }) => icon(size, <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>)

export const ArrowUpRightIcon = ({ size = 18 }) => icon(size, <path d="M7 17 17 7M8 7h9v9" />)

export const ChevronRightIcon = ({ size = 18 }) => icon(size, <path d="m9 6 6 6-6 6" />)

export const ShareIcon = ({ size = 18 }) =>
  icon(size, <><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" /></>)

export const GithubIcon = ({ size = 18 }) =>
  icon(size, <><path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 3.5c-.3 1.15-.3 2.35 0 3.5A5.4 5.4 0 0 0 4 10.5c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65S8.93 18.38 9 19v3" /><path d="M9 18c-4.51 2-5-2-7-2" /></>)

export const BracesIcon = ({ size = 18 }) =>
  icon(size, <><path d="M8 3H7a2 2 0 0 0-2 2v5a2 2 0 0 1-2 2 2 2 0 0 1 2 2v5a2 2 0 0 0 2 2h1" /><path d="M16 21h1a2 2 0 0 0 2-2v-5a2 2 0 0 1 2-2 2 2 0 0 1-2-2V5a2 2 0 0 0-2-2h-1" /></>)

export const DownloadIcon = ({ size = 18 }) =>
  icon(size, <><path d="M12 3v12" /><path d="m7 10 5 5 5-5" /><path d="M5 21h14" /></>)
