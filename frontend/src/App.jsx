import { Router, useRouter } from './router.jsx'
import { ThemeProvider } from './theme.jsx'
import { AuthProvider, useAuth } from './auth.jsx'
import { AppLayout, FocusLayout, PlainLayout } from './components/Layout.jsx'
import SignUp from './pages/SignUp.jsx'
import Landing from './pages/Landing.jsx'
import Goal from './pages/Goal.jsx'
import Drill from './pages/Drill.jsx'
import Result from './pages/Result.jsx'
import SkillCard from './pages/SkillCard.jsx'
import ResumeReport from './pages/ResumeReport.jsx'
import JobTrial from './pages/JobTrial.jsx'
import Home from './pages/Home.jsx'
import History from './pages/History.jsx'
import SharedSkillCard from './pages/SharedSkillCard.jsx'

// The landing page draws its own header.
const Bare = ({ children }) => children

// public: reachable without login. Resume Report and Job Trial are still mock screens (PDR-003: later).
const routes = {
  '/': { page: Landing, layout: Bare, public: true },
  '/signup': { page: SignUp, layout: Bare, public: true },
  '/login': { page: SignUp, layout: Bare, public: true },
  '/home': { page: Home, layout: AppLayout },
  '/history': { page: History, layout: AppLayout },
  '/goal': { page: Goal, layout: AppLayout },
  '/drill': { page: Drill, layout: FocusLayout },
  '/result': { page: Result, layout: AppLayout },
  '/skill-card': { page: SkillCard, layout: AppLayout },
  '/resume-report': { page: ResumeReport, layout: AppLayout },
  '/job-trial': { page: JobTrial, layout: AppLayout },
  // #/s/<token>: a shared Skill Card, public and read-only
  '/s/': { page: SharedSkillCard, layout: Bare, public: true },
}

function Screen() {
  const { path } = useRouter()
  const { account } = useAuth()
  let route = routes[path] || (path.startsWith('/s/') ? routes['/s/'] : path.startsWith('/result/') ? routes['/result'] : routes['/'])

  if (account === undefined) {
    return (
      <PlainLayout>
        <p className="muted" style={{ textAlign: 'center' }}>Loading…</p>
      </PlainLayout>
    )
  }
  if (!account && !route.public) {
    route = routes['/login'] // log in first, then this page opens
  }
  const Page = route.page
  const Layout = route.layout
  return (
    <Layout>
      <Page key={path} />
    </Layout>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Router>
          <Screen />
        </Router>
      </AuthProvider>
    </ThemeProvider>
  )
}
