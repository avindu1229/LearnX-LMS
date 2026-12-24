import { motion } from 'motion/react'
import { useCurrentUser } from '../../../app/AuthContext'
import { AdminPanel } from './AdminPanel'
import { HeroGreeting } from './HeroGreeting'
import { HeroSparks } from './HeroSparks'
import { text } from './heroTexts'
import { LecturerPanel } from './LecturerPanel'
import { StudentPanel } from './StudentPanel'
import { useRotating } from './useRotating'

/** The animated welcome banner at the top of every dashboard. */
export function DashboardHero() {
  const user = useCurrentUser()
  const now = new Date()
  const t = text[user.role]
  const line = useRotating(t.lines)
  const firstName = user.fullName.split(' ')[0]

  return (
    <motion.section
      className={`hero-banner role-${user.role}`}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="hero-grid" aria-hidden />
      <motion.span
        className="hero-orb"
        style={{ width: 320, height: 320, background: '#06b6d4', right: -80, top: -160 }}
        animate={{ x: [0, 30, 0], y: [0, 20, 0] }}
        transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.span
        className="hero-orb"
        style={{ width: 220, height: 220, background: '#f59e0b', right: 260, bottom: -150, opacity: 0.35 }}
        animate={{ x: [0, -30, 0] }}
        transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.span
        className="hero-orb"
        style={{ width: 240, height: 240, background: '#7c3aed', left: -90, bottom: -170, opacity: 0.4 }}
        animate={{ x: [0, 25, 0], y: [0, -15, 0] }}
        transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
      />
      <HeroSparks />

      <HeroGreeting now={now} firstName={firstName} line={line} heroText={t} />

      <motion.aside
        className="hero-panel"
        initial={{ opacity: 0, x: 24 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.25, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      >
        {user.role === 'student' ? (
          <StudentPanel />
        ) : user.role === 'lecturer' ? (
          <LecturerPanel />
        ) : (
          <AdminPanel />
        )}
      </motion.aside>
    </motion.section>
  )
}
