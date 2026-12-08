import { motion } from 'motion/react'
import { ArrowRight, BookOpen, CalendarDays, ClipboardCheck, CreditCard, ShieldCheck, Sparkles, Trophy, Users, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router'
import { useCurrentUser } from '../../app/AuthContext'
import type { Role } from '../../app/types'

const text: Record<Role, { line: string; actions: { label: string; to: string; kind: 'primary' | 'secondary' | 'ai' }[] }> = {
  student: {
    line: 'Pick up where you left off. Your courses, exams and progress are all here.',
    actions: [
      { label: 'Continue learning', to: '/courses', kind: 'primary' },
      { label: 'Ask the AI tutor', to: '/ai-tutor', kind: 'ai' },
    ],
  },
  lecturer: {
    line: 'See how your classes are doing, what needs marking and which topics need attention.',
    actions: [
      { label: 'My courses', to: '/courses', kind: 'primary' },
      { label: 'Marking queue', to: '/lecturer/marking', kind: 'secondary' },
    ],
  },
  admin: {
    line: 'Platform health, users and security at a glance.',
    actions: [
      { label: 'Manage users', to: '/admin/users', kind: 'primary' },
      { label: 'Lecturer approvals', to: '/admin/lecturers/pending', kind: 'secondary' },
    ],
  },
}

/** Three quick links on the right of the banner. */
const chips: Record<Role, { icon: LucideIcon; label: string; to: string }[]> = {
  student: [{ icon: BookOpen, label: 'My courses', to: '/courses' }, { icon: Trophy, label: 'My badges', to: '/student/achievements' }, { icon: Sparkles, label: 'AI tutor', to: '/ai-tutor' }],
  lecturer: [{ icon: BookOpen, label: 'Materials', to: '/lecturer/materials' }, { icon: ClipboardCheck, label: 'Exams', to: '/lecturer/exams' }, { icon: Sparkles, label: 'AI questions', to: '/lecturer/questions/ai' }],
  admin: [{ icon: Users, label: 'Users', to: '/admin/users' }, { icon: CreditCard, label: 'Payments', to: '/admin/payments' }, { icon: ShieldCheck, label: 'Security', to: '/admin/activity' }],
}

function greeting(hour: number) {
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

/** The coloured welcome banner at the top of every dashboard. */
export function DashboardHero() {
  const user = useCurrentUser()
  const now = new Date()
  const t = text[user.role]
  const firstName = user.fullName.split(' ')[0]

  return (
    <motion.section className={`hero-banner role-${user.role}`} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
      <motion.span className="hero-orb" style={{ width: 260, height: 260, background: '#06b6d4', right: -60, top: -120 }}
        animate={{ x: [0, 20, 0], y: [0, 15, 0] }} transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }} />
      <motion.span className="hero-orb" style={{ width: 180, height: 180, background: '#f59e0b', right: 180, bottom: -120, opacity: 0.35 }}
        animate={{ x: [0, -18, 0] }} transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }} />

      <div style={{ position: 'relative' }}>
        <div className="hero-date"><CalendarDays size={13} style={{ verticalAlign: '-2px' }} /> {now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</div>
        <h1>{greeting(now.getHours())}, {firstName} <motion.span style={{ display: 'inline-block', originX: 0.7, originY: 0.7 }}
          animate={{ rotate: [0, 16, -8, 14, 0] }} transition={{ duration: 1.6, delay: 0.5 }}>👋</motion.span></h1>
        <p>{t.line}</p>
        <div className="hero-actions">
          {t.actions.map((a) => (
            <Link key={a.to} to={a.to} className={`btn btn-${a.kind}`}>
              {a.kind === 'ai' ? <Sparkles size={16} /> : null}{a.label}
            </Link>
          ))}
        </div>
      </div>

      <nav className="hero-art" aria-label="Quick links">
        {chips[user.role].map((c, i) => (
          <motion.div key={c.label} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 + i * 0.1, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}>
            <Link to={c.to} className="hero-chip"><c.icon size={16} /><strong>{c.label}</strong><ArrowRight size={14} className="hero-chip-go" /></Link>
          </motion.div>
        ))}
      </nav>
    </motion.section>
  )
}
