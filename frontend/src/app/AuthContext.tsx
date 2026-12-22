import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api, PASSWORD_CHANGE_REQUIRED_EVENT, SESSION_ENDED_EVENT } from '../lib/api'
import type { CurrentUser, Role } from './types'

interface AuthState {
  /** undefined = still checking, null = signed out */
  user: CurrentUser | null | undefined
  signIn: (email: string, password: string) => Promise<CurrentUser>
  signOut: () => Promise<void>
  refresh: () => Promise<void>
  sessionEnded: boolean
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null | undefined>(undefined)
  const [sessionEnded, setSessionEnded] = useState(false)

  const refresh = useCallback(async () => {
    try {
      setUser(await api.get<CurrentUser>('/auth/me'))
    } catch {
      setUser(null)
    }
  }, [])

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

export const homePath = (role: Role) => `/${role}/dashboard`
