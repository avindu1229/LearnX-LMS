import { AnimatePresence, motion } from 'motion/react'
import { Flame, Sparkles, Trophy } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Logo } from '../../../components/Logo'

const slides = [
  {
    title: (
      <>
        Your personal <span style={{ color: '#c4b5fd' }}>AI tutor</span>, any time.
      </>
    ),
    text: 'Ask questions about your lessons in English or Sinhala and get answers from your own course materials.',
  },
  {
    title: (
      <>
        Know exactly <span style={{ color: '#7dd3fc' }}>what to study</span> next.
      </>
    ),
    text: 'LearnX finds your weak topics and builds a study plan that fits you.',
  },
  {
    title: (
      <>
        Stay motivated with <span style={{ color: '#fcd34d' }}>streaks & badges</span>.
      </>
    ),
    text: 'Earn XP, keep your streak alive and climb the leaderboard with your classmates.',
  },
]

/**
 * Frame for the public sign-in / sign-up pages: a brand panel on the left with
 * rotating highlights, and the form on the right. On phones only the form is shown.
 */
export function AuthShell({
  title,
  subtitle,
  wide,
  topLink,
  children,
}: {
  title: string
  subtitle?: ReactNode
  wide?: boolean
  topLink?: ReactNode
  children: ReactNode
}) {
  const [slide, setSlide] = useState(0)

  useEffect(() => {
    const id = window.setInterval(() => setSlide((s) => (s + 1) % slides.length), 5500)
    return () => window.clearInterval(id)
  }, [])

  return (
    <div className="auth">
      <aside className="auth-side">
        <div className="auth-side-grid" />
        <motion.span
          className="auth-side-orb"
          style={{ width: 420, height: 420, background: 'rgb(47 84 235 / 0.55)', left: -120, top: -140 }}
          animate={{ x: [0, 40, 0], y: [0, 30, 0] }}
          transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.span
          className="auth-side-orb"
          style={{ width: 300, height: 300, background: 'rgb(6 182 212 / 0.35)', right: -100, bottom: 40 }}
          animate={{ x: [0, -30, 0], y: [0, -20, 0] }}
          transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.span
          className="auth-side-orb"
          style={{ width: 200, height: 200, background: 'rgb(245 158 11 / 0.25)', left: '40%', bottom: -100 }}
          animate={{ x: [0, 20, 0] }}
          transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
        />

        <Link to="/" className="brand">
          <Logo />
        </Link>

        <div className="auth-quote">
          <div className="auth-slide">
            <AnimatePresence mode="wait">
              <motion.div
                key={slide}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.45 }}
              >
                <h2>{slides[slide].title}</h2>
                <p style={{ marginTop: '0.75rem' }}>{slides[slide].text}</p>
              </motion.div>
            </AnimatePresence>
          </div>
          <div className="auth-dots">
            {slides.map((_, i) => (
              <button
                key={i}
                className={i === slide ? 'on' : ''}
                onClick={() => setSlide(i)}
                aria-label={`Show highlight ${i + 1}`}
              />
            ))}
          </div>
        </div>

        <div className="auth-cards" aria-hidden>
          <Chip
            style={{ left: 0, top: 0 }}
            delay={0}
            icon={<Sparkles size={16} />}
            tone="violet"
            title="AI tutor"
            note="“Explain integration simply”"
          />
          <Chip
            style={{ left: '38%', top: 58 }}
            delay={0.8}
            icon={<Flame size={16} />}
            tone="amber"
            title="7-day streak"
            note="Keep it going!"
          />
          <Chip
            style={{ left: '6%', top: 104 }}
            delay={1.6}
            icon={<Trophy size={16} />}
            tone="green"
            title="Badge earned"
            note="Quiz master"
          />
        </div>

        <div className="auth-foot">© {new Date().getFullYear()} LearnX · Learn smarter.</div>
      </aside>

      <main className="auth-main">
        <div className="auth-top">
          <Link to="/" className="brand">
            <Logo />
          </Link>
          <span>{topLink}</span>
        </div>
        <motion.div
          className={`auth-form ${wide ? 'wide' : ''}`}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
          <h1>{title}</h1>
          {subtitle ? <p className="lead">{subtitle}</p> : <div style={{ height: '1rem' }} />}
          {children}
        </motion.div>
      </main>
    </div>
  )
}

function Chip({
  style,
  delay,
  icon,
  tone,
  title,
  note,
}: {
  style: React.CSSProperties
  delay: number
  icon: ReactNode
  tone: string
  title: string
  note: string
}) {
  return (
    <motion.div
      className="auth-chip"
      style={style}
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0, y: [0, -6, 0] }}
      transition={{
        opacity: { delay: 0.4 + delay / 2 },
        x: { delay: 0.4 + delay / 2 },
        y: { duration: 5, repeat: Infinity, ease: 'easeInOut', delay },
      }}
    >
      <span className={`float-icon tone-${tone}`}>{icon}</span>
      <div>
        <strong>{title}</strong>
        <small>{note}</small>
      </div>
    </motion.div>
  )
}
