import { Link, NavLink } from '../router.jsx'
import { useTheme } from '../theme.jsx'
import { useAuth } from '../auth.jsx'
import { HistoryIcon, HomeIcon, LogOutIcon, LogoMark, MoonIcon, SunIcon, UserIcon } from './Icons.jsx'

// Home stays active on the assessment pages it starts (as in the design); Profile is the Skill Card.
const sections = [
  { to: '/home', label: 'Home', icon: HomeIcon, match: ['/home', '/goal', '/result', '/resume-report', '/job-trial'] },
  { to: '/history', label: 'History', icon: HistoryIcon },
  { to: '/skill-card', label: 'Profile', icon: UserIcon },
]

export function ThemeToggle({ className = 'theme-toggle' }) {
  const { theme, toggleTheme } = useTheme()
  const dark = theme === 'dark'
  return (
    <button
      type="button"
      className={className}
      onClick={toggleTheme}
      aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={dark ? 'Light mode' : 'Dark mode'}
    >
      {dark ? <SunIcon /> : <MoonIcon />}
    </button>
  )
}

function Logo() {
  return (
    <Link to="/home" className="logo">
      <LogoMark size={24} />
      estimate
    </Link>
  )
}

function Account({ children }) {
  const { account, signOut } = useAuth()
  if (!account) return null
  return (
    <div className="account">
      <span className="avatar" aria-hidden="true">
        {account.username.slice(0, 2).toUpperCase()}
      </span>
      <span className="account__name">{account.username}</span>
      {children}
      <button type="button" className="icon-btn icon-btn--sm" onClick={signOut} aria-label="Log out" title="Log out">
        <LogOutIcon />
      </button>
    </div>
  )
}

// Desktop: a left sidebar. Phones (under 720px): a slim top bar and a tab bar at the bottom.
export function AppLayout({ children }) {
  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="sidebar__top">
          <Logo />
          <nav className="side-nav" aria-label="Main">
            {sections.map(({ to, label, icon: Icon, match }) => (
              <NavLink key={to} to={to} match={match}>
                <Icon />
                {label}
              </NavLink>
            ))}
          </nav>
        </div>
        <div className="sidebar__bottom">
          <Account>
            <ThemeToggle className="icon-btn icon-btn--sm" />
          </Account>
        </div>
      </aside>
      <header className="mobile-top">
        <Logo />
        <ThemeToggle className="icon-btn" />
        <Account />
      </header>
      <main className="page shell__main">{children}</main>
      <nav className="tabbar" aria-label="Main">
        {sections.map(({ to, label, icon: Icon, match }) => (
          <NavLink key={to} to={to} match={match}>
            <Icon size={22} />
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

// The Drill: no navigation, so nothing pulls the user away from the question.
export function FocusLayout({ children }) {
  const goal = useAuth().account?.goal
  return (
    <div className="app">
      <header className="app-header">
        <div className="app-header__inner">
          {/* The Drill page draws its own bar with Save and exit, technology and progress. */}
          <span className="focus-title">
            <LogoMark size={22} />
            {goal && (
              <span>
                Goal: <strong className="goal-text">{goal.level} {goal.role}</strong>
              </span>
            )}
          </span>
          <div className="header-actions">
            <ThemeToggle />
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
