import { CalendarDays, Sparkles } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { Link } from 'react-router'

/** Good morning, afternoon or evening. */
function greeting(hour: number) {
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

/** What HeroGreeting needs. */
type HeroGreetingProps = {
  now: Date
  firstName: string
  line: string
  heroText: {
    lines: string[]
    actions: { label: string; to: string; kind: 'primary' | 'secondary' | 'ai' }[]
  }
}

/** The date, the greeting and two buttons. */
export function HeroGreeting({ now, firstName, line, heroText }: HeroGreetingProps) {
  return (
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
      <RotatingLine line={line} />
      <div className="hero-actions">
        {heroText.actions.map((a) => (
          <Link key={a.to} to={a.to} className={`btn btn-${a.kind}`}>
            {a.kind === 'ai' ? <Sparkles size={16} /> : null}
            {a.label}
          </Link>
        ))}
      </div>
    </div>
  )
}

/** One short line that changes every few seconds. */
function RotatingLine({ line }: { line: string }) {
  return (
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
  )
}
