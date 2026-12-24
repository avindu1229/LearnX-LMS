import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api, PASSWORD_CHANGE_REQUIRED_EVENT, SESSION_ENDED_EVENT } from '../lib/api'
import type { CurrentUser, Role } from './types'
import { useAccountWatch } from './useAccountWatch'

/** What every page can ask about the signed-in user. */
interface AuthState {
  /** undefined = still checking, null = signed out */
  user: CurrentUser | null | undefined
  signIn: (email: string, password: string) => Promise<CurrentUser>
  signOut: () => Promise<void>
  refresh: () => Promise<void>
  sessionEnded: boolean
}

/** Carries the signed-in user to all pages. */
const AuthContext = createContext<AuthState | null>(null)

/** Keeps the signed-in user for the whole app. main.tsx puts it around every page. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null | undefined>(undefined)
  const [sessionEnded, setSessionEnded] = useState(false)

  // Asks the server again who is signed in.
  const refresh = useCallback(async () => {
    try {
      setUser(await api.get<CurrentUser>('/auth/me'))
    } catch {
      setUser(null)
    }
  }, [])

  // At the start: find out who is signed in, then listen for messages from lib/api.ts.
  useEffect(() => {
    api.get<CurrentUser>('/auth/me').then(setUser, () => setUser(null))
    const onEnded = () => {
      setSessionEnded(true)
      setUser(null)
    }
    const onMustChange = () => void refresh()
    window.addEventListener(SESSION_ENDED_EVENT, onEnded)
    window.addEventListener(PASSWORD_CHANGE_REQUIRED_EVENT, onMustChange)
    return () => {
      window.removeEventListener(SESSION_ENDED_EVENT, onEnded)
      window.removeEventListener(PASSWORD_CHANGE_REQUIRED_EVENT, onMustChange)
    }
  }, [refresh])

  // Notices when another account signs in from another tab of this browser.
  useAccountWatch(user, setUser)

  const value = useMemo<AuthState>(
    () => ({
      user,
      sessionEnded,
      refresh,
      signIn: async (email, password) => {
        const signedIn = await api.post<CurrentUser>('/auth/login', { email, password })
        setSessionEnded(false)
        setUser(signedIn)
        return signedIn
      },
      signOut: async () => {
        await api.post('/auth/logout').catch(() => undefined)
        setUser(null)
      },
    }),
    [user, sessionEnded, refresh],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

/** Gives a component the signed-in user, signIn and signOut. */
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}

/** The signed-in user. Only use inside pages that are behind RequireAuth. */
export function useCurrentUser(): CurrentUser {
  const { user } = useAuth()
  if (!user) throw new Error('useCurrentUser used on a public page')
  return user
}

/** The first page after sign-in, for example /student/dashboard. */
export const homePath = (role: Role) => `/${role}/dashboard`
