import { motion } from 'motion/react'
import { ease } from '../../../components/motion/ease'
import '../styles/ring.css'

/** A ring that fills up to the score. It is white on a dark banner and blue on a card. */
export function ScoreRing({ value, label, size = 132 }: { value: number; label: string; size?: number }) {
  const filled = Math.max(0, Math.min(100, value)) / 100
  return (
    <div
      className="score-ring"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${label}: ${value}%`}
    >
      <svg viewBox="0 0 100 100" aria-hidden>
        <circle className="score-ring-track" cx="50" cy="50" r="45" />
        {filled > 0 ? (
          <motion.circle
            className="score-ring-value"
            cx="50"
            cy="50"
            r="45"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: filled }}
            transition={{ duration: 1.1, ease }}
          />
        ) : null}
      </svg>
      <div className="score-ring-text">
        <strong>{Math.round(value)}%</strong>
        <small>{label}</small>
      </div>
    </div>
  )
}
