import { createContext, useContext } from 'react'
import type { User } from '../shared/types.ts'

interface Auth {
  user: User
  logout: () => void
}

export const AuthContext = createContext<Auth | null>(null)

/** The signed-in user. Only use inside pages that are shown after sign-in. */
export function useAuth(): Auth {
  const auth = useContext(AuthContext)
  if (!auth) throw new Error('useAuth used outside a signed-in page')
  return auth
}
