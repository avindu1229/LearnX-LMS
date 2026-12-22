import { AnimatePresence, motion } from 'motion/react'
import { CalendarDays, Flame, Sparkles, Zap } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useCurrentUser } from '../../app/AuthContext'
import type { Role } from '../../app/types'
import { CountUp } from '../../components/motion'
import { useApi } from '../../lib/useApi'
import { dashboardApi } from './api'

const text: Record<
  Role,
  { lines: string[]; actions: { label: string; to: string; kind: 'primary' | 'secondary' | 'ai' }[] }
> = {
  student: {
    lines: [
      'Pick up where you left off. Your courses, exams and progress are all here.',
      'Tip: 25 focused minutes beat 2 hours of scrolling. Try one practice quiz today.',
      'Stuck on a topic? The AI tutor explains it in English or Sinhala.',
    ],
    actions: [
      { label: 'Continue learning', to: '/courses', kind: 'primary' },
      { label: 'Ask the AI tutor', to: '/ai-tutor', kind: 'ai' },
    ],
  },
  lecturer: {
    lines: [
      'See how your classes are doing, what needs marking and which topics need attention.',
      'Tip: let AI draft questions from your notes, then review and publish.',
      'Students learn faster when feedback comes within 48 hours.',
    ],
    actions: [
      { label: 'My courses', to: '/courses', kind: 'primary' },
      { label: 'Generate questions with AI', to: '/lecturer/questions/ai', kind: 'ai' },
    ],
  },
  admin: {
    lines: [
      'Platform health, users and security at a glance.',
      'Tip: review lecturer approvals daily so new courses go live faster.',
      'All core services are being watched. You will see problems here first.',
    ],
    actions: [
      { label: 'Manage users', to: '/admin/users', kind: 'primary' },
      { label: 'Lecturer approvals', to: '/admin/lecturers/pending', kind: 'secondary' },
    ],
  },
}

function greeting(hour: number) {
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

/** Cycles through a few short lines, one every few seconds. */
function useRotating(lines: string[], ms = 6000) {
  const [i, setI] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % lines.length), ms)
    return () => clearInterval(t)
  }, [lines.length, ms])
  return lines[i]
}

/** Tiny dots that drift upwards behind the banner text. Pure decoration. */
const sparks = Array.from({ length: 14 }, (_, i) => ({
  left: `${(i * 37) % 100}%`,
  delay: (i * 0.9) % 7,
  size: 2 + (i % 3),
  dur: 7 + (i % 5),
}))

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
      <div className="hero-sparks" aria-hidden>
        {sparks.map((s, i) => (
          <span
            key={i}
            style={{
              left: s.left,
              width: s.size,
              height: s.size,
              animationDelay: `${s.delay}s`,
              animationDuration: `${s.dur}s`,
            }}
          />
        ))}
      </div>

      <div className="hero-main">
        <div className="hero-date">
          <CalendarDays size={13} style={{ verticalAlign: '-2px' }} />{' '}
          {now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}
        </div>
        <h1>
          {greeting(now.getHours())}, <span className="hero-name">{firstName}</span>{' '}
          <motion.span
            style={{ display: 'inline-block', originX: 0.7, originY: 0.7 }}
            animate={{ rotate: [0, 16, -8, 14, 0] }}
            transition={{ duration: 1.6, delay: 0.5 }}
          >
            👋
          </motion.span>
        </h1>
        <div className="hero-line">
          <AnimatePresence mode="wait">
            <motion.p
              key={line}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.35 }}
            >
              {line}
            </motion.p>
          </AnimatePresence>
        </div>
        <div className="hero-actions">
          {t.actions.map((a) => (
            <Link key={a.to} to={a.to} className={`btn btn-${a.kind}`}>
              {a.kind === 'ai' ? <Sparkles size={16} /> : null}
              {a.label}
            </Link>
          ))}
        </div>
      </div>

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

/** A glowing ring for the hero panel. */
function HeroRing({ value, children }: { value: number; children: React.ReactNode }) {
  const size = 96,
    stroke = 8,
    r = (size - stroke) / 2,
    c = 2 * Math.PI * r
  return (
    <div className="hero-ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <defs>
          <linearGradient id="heroRingGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fbbf24" />
            <stop offset="100%" stopColor="#22d3ee" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="rgb(255 255 255 / 0.14)"
          strokeWidth={stroke}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="url(#heroRingGrad)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - value / 100) }}
          transition={{ duration: 1.6, delay: 0.4, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <div className="hero-ring-center">{children}</div>
    </div>
  )
}

function StudentPanel() {
  const { data } = useApi(dashboardApi.student, [])
  if (!data) return <PanelSkeleton />
  const { level, streak, week } = data
  const pct = Math.round((level.current / level.target) * 100)
  return (
    <>
      <div className="hero-panel-row">
        <HeroRing value={pct}>
          <small>Level</small>
          <strong>{level.level}</strong>
        </HeroRing>
        <div className="hero-panel-stats">
          <div>
            <Zap size={15} className="hp-ico hp-amber" />
            <span>
              <strong>
                <CountUp value={level.xp} />
              </strong>{' '}
              XP in total
            </span>
          </div>
          <div>
            <Flame size={15} className="hp-ico hp-flame" />
            <span>
              <strong>{streak.current}-day</strong> streak
            </span>
          </div>
          <small>
            {level.target - level.current} XP to level {level.level + 1}
          </small>
        </div>
      </div>
      <div className="hero-week">
        {week.map((d, i) => (
          <motion.span
            key={d.date}
            className={`hero-day ${d.done ? 'done' : ''} ${d.today ? 'today' : ''}`}
            title={d.done ? 'Studied' : 'Not yet'}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.6 + i * 0.06, type: 'spring', stiffness: 400, damping: 18 }}
          >
            <i>{d.done ? '✓' : ''}</i>
            {d.day}
          </motion.span>
        ))}
      </div>
    </>
  )
}

function PanelSkeleton() {
  return (
    <div className="hero-panel-row" aria-hidden>
      <HeroRing value={0}>
        <small>…</small>
      </HeroRing>
      <div className="hero-panel-stats">
        <small>Loading…</small>
      </div>
    </div>
  )
}

function LecturerPanel() {
  const { data } = useApi(dashboardApi.lecturer, [])
  if (!data) return <PanelSkeleton />
  const { hero, kpis } = data
  return (
    <div className="hero-panel-row">
      <HeroRing value={hero.markedPercent}>
        <small>Marked</small>
        <strong>{hero.markedPercent}%</strong>
      </HeroRing>
      <div className="hero-panel-stats">
        <div>
          <span className="hp-dot hp-dot-cyan" />
          <span>
            <strong>{hero.examsToday}</strong> exam(s) today
          </span>
        </div>
        <div>
          <span className="hp-dot hp-dot-amber" />
          <span>
            <strong>{kpis.answersToMark}</strong> answers to mark
          </span>
        </div>
        <div>
          <span className="hp-dot hp-dot-violet" />
          <span>
            <strong>{hero.draftQuestions}</strong> draft questions to review
          </span>
        </div>
      </div>
    </div>
  )
}

function AdminPanel() {
  const { data } = useApi(dashboardApi.admin, [])
  if (!data) return <PanelSkeleton />
  const h = data.health
  const hours = h.uptimeHours
  const rows: { name: string; note: string; ok: boolean }[] = [
    { name: 'Database', note: `${h.databaseLatencyMs} ms`, ok: h.database === 'OK' },
    {
      name: 'AI',
      note: h.aiConfigured ? `${h.aiCallsToday} calls today` : 'practice mode (no key)',
      ok: h.aiFailuresToday === 0,
    },
    { name: 'Email', note: h.emailConfigured ? 'ready' : 'not set up', ok: h.emailConfigured },
  ]
  return (
    <div className="hero-panel-row">
      <HeroRing value={100}>
        <small>Running</small>
        <strong>{hours < 1 ? '<1h' : hours < 48 ? `${hours}h` : `${Math.round(hours / 24)}d`}</strong>
      </HeroRing>
      <div className="hero-panel-stats">
        {rows.map((r) => (
          <div key={r.name}>
            <span className={`hp-pulse hp-${r.ok ? 'ok' : 'warn'}`} />
            <span>
              <strong>{r.name}</strong> {r.note}
            </span>
          </div>
        ))}
        <small>{h.activeSessions} people signed in</small>
      </div>
    </div>
  )
}
