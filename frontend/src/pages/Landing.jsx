import { useRef, useState } from 'react'
import { Link, useRouter } from '../router.jsx'
import { useAuth } from '../auth.jsx'
import { ThemeToggle } from '../components/Layout.jsx'
import { LogoMark } from '../components/Icons.jsx'
import CodeRain from '../components/CodeRain.jsx'
import LogoSphere, { PICK_KEY } from '../components/LogoSphere.jsx'

// Landing: one viewport, one action.
export default function Landing() {
  const { navigate } = useRouter()
  const { account } = useAuth()
  const sphere = useRef(null)
  const [picked, setPicked] = useState(null)

  // Click a logo to pick it, click it again to clear. New Drill starts with it selected.
  const pick = (name) => {
    const next = name === picked ? null : name
    setPicked(next)
    try {
      if (next) sessionStorage.setItem(PICK_KEY, next)
      else sessionStorage.removeItem(PICK_KEY)
    } catch {
      // Storage blocked: the pick only changes the button text.
    }
  }

  const go = async () => {
    await sphere.current?.warp()
    navigate(account ? (picked ? '/goal' : '/home') : '/signup')
  }

  return (
    <div className="landing">
      <CodeRain />
      <LogoSphere ref={sphere} onPick={pick} picked={picked} />

      <header className="landing__top">
        <span className="logo logo--static logo--lg">
          <LogoMark size={28} />
          estimate
        </span>
        <div className="landing__top-actions">
          {!account && (
            <Link to="/login" className="btn btn--secondary btn--sm">
              Log in
            </Link>
          )}
          <ThemeToggle />
        </div>
      </header>

      <main className="landing__center">
        <h1 className="sr-only">estimate: AI skill assessment for tech roles</h1>
        <button
          type="button"
          className="landing__cta"
          onClick={go}
          onPointerEnter={() => sphere.current?.charge(true)}
          onPointerLeave={() => sphere.current?.charge(false)}
          onFocus={() => sphere.current?.charge(true)}
          onBlur={() => sphere.current?.charge(false)}
        >
          {picked ? `What’s my ${picked} level?` : 'What’s my level?'}
        </button>
      </main>
    </div>
  )
}
