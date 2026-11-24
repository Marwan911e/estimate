import { Link, NavLink } from '../router.jsx'
import { useTheme } from '../theme.jsx'
import { useAuth } from '../auth.jsx'
import { BriefcaseIcon, CloseIcon, DocIcon, HexIcon, LogoMark, MoonIcon, SunIcon, TargetIcon } from './Icons.jsx'

const sections = [
  { to: '/skill-card', label: 'Skill Card', short: 'Skill Card', icon: HexIcon },
  { to: '/goal', label: 'Drill', short: 'Drill', icon: TargetIcon, match: ['/goal', '/drill', '/result'] },
  { to: '/resume-report', label: 'Resume Report', short: 'Resume', icon: DocIcon },
  { to: '/job-trial', label: 'Job Trial', short: 'Job Trial', icon: BriefcaseIcon },
]

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()
  const dark = theme === 'dark'
  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={toggleTheme}
      aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
    >
      {dark ? <SunIcon /> : <MoonIcon />}
      <span className="theme-toggle__label">{dark ? 'Light' : 'Dark'}</span>
    </button>
  )
}

function Logo() {
  return (
    <Link to="/skill-card" className="logo">
      <LogoMark />
      estimate
    </Link>
  )
}

function Avatar() {
  const { account, signOut } = useAuth()
  if (!account) return null
  return (
    <span className="user">
      <span className="avatar" aria-hidden="true">
        {account.username.slice(0, 2).toUpperCase()}
      </span>
      <span className="user__name">{account.username}</span>
      <button type="button" className="btn btn--secondary btn--sm" onClick={signOut}>
        Log out
      </button>
    </span>
  )
}

// Desktop: top navigation. Phones (under 720px): the same header without links,
// plus a tab bar at the bottom.
export function AppLayout({ children }) {
  return (
    <div className="app">
      <header className="app-header">
        <div className="app-header__inner">
          <Logo />
          <nav className="nav" aria-label="Main">
            {sections.map((s) => (
              <NavLink key={s.to} to={s.to} match={s.match}>
                {s.label}
              </NavLink>
            ))}
          </nav>
          <div className="header-actions">
            <ThemeToggle />
            <Avatar />
          </div>
        </div>
      </header>
      <main className="page">{children}</main>
      <nav className="tabbar" aria-label="Main">
        {sections.map((s) => {
          const Icon = s.icon
          return (
            <NavLink key={s.to} to={s.to} match={s.match}>
              <Icon />
              {s.short}
            </NavLink>
          )
        })}
      </nav>
    </div>
  )
}

// The Drill: no navigation, so nothing pulls the user away from the question.
export function FocusLayout({ children }) {
  const goal = useAuth().account?.goal ?? { role: '', level: '—' }
  return (
    <div className="app">
      <header className="app-header">
        <div className="app-header__inner">
          <span className="logo logo--static">
            <LogoMark />
            <span className="hide-mobile">estimate</span>
          </span>
          <span className="focus-title">
            Goal: <strong className="goal-text">{goal.level} {goal.role}</strong>
          </span>
          <div className="header-actions">
            <ThemeToggle />
            <Link to="/skill-card" className="btn btn--secondary btn--sm hide-mobile">
              Save and exit
            </Link>
            <Link to="/skill-card" className="icon-btn show-mobile" aria-label="Save and exit">
              <CloseIcon />
            </Link>
          </div>
        </div>
      </header>
      <main className="page page--narrow">{children}</main>
    </div>
  )
}

// Sign up: logo and theme toggle only.
export function PlainLayout({ children }) {
  return (
    <div className="app">
      <header className="plain-header">
        <span className="logo logo--static logo--lg">
          <LogoMark size={28} />
          estimate
        </span>
        <ThemeToggle />
      </header>
      <main className="page">{children}</main>
    </div>
  )
}
