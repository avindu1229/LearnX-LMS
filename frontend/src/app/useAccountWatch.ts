import { useEffect } from 'react'
import { api, NOT_ALLOWED_EVENT } from '../lib/api'
import { notify } from '../lib/notify'
import type { CurrentUser } from './types'

/**
 * A browser keeps only ONE LearnX sign-in, shared by all tabs. If you sign in as a lecturer in a
 * second tab, the first tab still shows the admin pages, but the server now sees a lecturer.
 * This asks the server again who is signed in when you come back to a tab, or when the
 * server says "not allowed". If the account is different, the page changes to the new account.
 */
export function useAccountWatch(user: CurrentUser | null | undefined, setUser: (user: CurrentUser) => void) {
  const userId = user?.id
  useEffect(() => {
    if (!userId) return // nobody is signed in
    const check = async () => {
      const now = await api.get<CurrentUser>('/auth/me').catch(() => null)
      if (!now || now.id === userId) return
      notify.info(`This browser is now signed in as ${now.fullName}.`)
      setUser(now)
    }
    window.addEventListener('focus', check)
    window.addEventListener(NOT_ALLOWED_EVENT, check)
    return () => {
      window.removeEventListener('focus', check)
      window.removeEventListener(NOT_ALLOWED_EVENT, check)
    }
  }, [userId, setUser])
}
