import { Flame, Sparkles, Trophy } from 'lucide-react'
import { motion } from 'motion/react'
import type { ReactNode } from 'react'

/** Three small cards that float: AI tutor, streak and badge. */
export function AuthChips() {
  return (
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
  )
}

/** One small floating card. */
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
