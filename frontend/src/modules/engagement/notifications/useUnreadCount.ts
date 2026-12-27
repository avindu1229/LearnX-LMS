import { useEffect, useState } from 'react'
import { notificationsApi } from '../api/notificationsApi'

/** How many notifications are unread. Asks again when `key` changes and every 60 seconds, but not in a hidden tab. */
export function useUnreadCount(key: string) {
  const [unread, setUnread] = useState(0)
  useEffect(() => {
    let alive = true
    const load = () => {
      if (document.hidden) return
      notificationsApi
        .unreadCount()
        .then((r) => {
          if (alive) setUnread(r.unread)
        })
        .catch(() => {})
    }
    load()
    const timer = window.setInterval(load, 60_000)
    // Back in this tab: show the right number at once.
    document.addEventListener('visibilitychange', load)
    return () => {
      alive = false
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', load)
    }
  }, [key])
  return unread
}
