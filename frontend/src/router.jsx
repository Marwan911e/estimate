import { createContext, useContext, useEffect, useState } from 'react'

// A tiny hash router: #/goal, #/drill, ... It needs no extra dependency and no
// server config. Swap it for react-router when the real app needs real URLs.

const RouterContext = createContext({ path: '/', navigate: () => {} })

function currentPath() {
  const hash = window.location.hash.replace(/^#/, '')
  return hash || '/'
}

export function Router({ children }) {
  const [path, setPath] = useState(currentPath)

  useEffect(() => {
    const onChange = () => {
      setPath(currentPath())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  const navigate = (to) => {
    window.location.hash = to
  }

  return <RouterContext.Provider value={{ path, navigate }}>{children}</RouterContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components -- context hook lives next to its provider
export function useRouter() {
  return useContext(RouterContext)
}

export function Link({ to, children, ...props }) {
  return (
    <a href={'#' + to} {...props}>
      {children}
    </a>
  )
}

export function NavLink({ to, match, children, ...props }) {
  const { path } = useRouter()
  const active = (match || [to]).includes(path)
  return (
    <Link to={to} aria-current={active ? 'page' : undefined} {...props}>
      {children}
    </Link>
  )
}
