import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { logout, me } from './api/client.js'

// The logged-in account (TDR-003) and its Goal (PDR-003): { id, username, github, goal }.
// null when logged out; undefined while the app is still asking the backend.
const AuthContext = createContext({ account: undefined, setAccount: () => {}, signOut: () => {} })

export function AuthProvider({ children }) {
  const [account, setAccount] = useState(undefined)

  useEffect(() => {
    me()
      .then(setAccount)
      .catch(() => setAccount(null))
  }, [])

  const signOut = useCallback(async () => {
    await logout().catch(() => {})
    setAccount(null)
    window.location.hash = '/'
  }, [])

  return <AuthContext.Provider value={{ account, setAccount, signOut }}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components -- context hook lives next to its provider
export function useAuth() {
  return useContext(AuthContext)
}
