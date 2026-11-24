import { Router, useRouter } from './router.jsx'
import { ThemeProvider } from './theme.jsx'
import { GoalProvider } from './goal.jsx'
import { AppLayout, FocusLayout, PlainLayout } from './components/Layout.jsx'
import SignUp from './pages/SignUp.jsx'
import Welcome from './pages/Welcome.jsx'
import Goal from './pages/Goal.jsx'
import Drill from './pages/Drill.jsx'
import Result from './pages/Result.jsx'
import SkillCard from './pages/SkillCard.jsx'
import ResumeReport from './pages/ResumeReport.jsx'
import JobTrial from './pages/JobTrial.jsx'
import Interview from './pages/Interview.jsx'

const routes = {
  '/': { page: SignUp, layout: PlainLayout },
  '/signup': { page: SignUp, layout: PlainLayout },
  '/welcome': { page: Welcome, layout: AppLayout },
  '/goal': { page: Goal, layout: AppLayout },
  '/drill': { page: Drill, layout: FocusLayout },
  '/result': { page: Result, layout: AppLayout },
  '/skill-card': { page: SkillCard, layout: AppLayout },
  '/resume-report': { page: ResumeReport, layout: AppLayout },
  '/job-trial': { page: JobTrial, layout: AppLayout },
  '/interview': { page: Interview, layout: AppLayout },
}

function Screen() {
  const { path } = useRouter()
  const route = routes[path] || routes['/']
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
      <GoalProvider>
        <Router>
          <Screen />
        </Router>
      </GoalProvider>
    </ThemeProvider>
  )
}
