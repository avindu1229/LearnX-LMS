import { Clock, LogOut, UserRound } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useAuth, useCurrentUser } from '../AuthContext'

/** My name at the top right: profile, password and sign out. */
export function UserMenu() {
  const user = useCurrentUser()
  const { signOut } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  const onSignOut = async () => {
    await signOut()
    navigate('/login', { replace: true })
  }

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <button
        className="user-chip"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <span className="avatar" aria-hidden>
          {initials(user.fullName)}
        </span>
        <span className="user-meta">
          <strong style={{ display: 'block', fontSize: '0.88rem', lineHeight: 1.2 }}>{user.fullName}</strong>
          <small>{user.role}</small>
        </span>
      </button>
      <AnimatePresence>
        {open ? (
          <motion.div
            className="dropdown"
            role="menu"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            onClick={() => setOpen(false)}
          >
            <div className="dropdown-head">
              <strong>{user.fullName}</strong>
              <small>{user.email}</small>
            </div>
            <hr />
            {user.mustChangePassword ? null : (
              <>
                <Link to="/profile" role="menuitem">
                  <UserRound size={16} /> My profile
                </Link>
                {user.role === 'student' ? null : (
                  <Link to="/activity" role="menuitem">
                    <Clock size={16} /> Account activity
                  </Link>
                )}
                <hr />
              </>
            )}
            <button role="menuitem" onClick={onSignOut}>
              <LogOut size={16} /> Sign out
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  )
}

/** "Nimal Perera" becomes "NP". */
export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('')
