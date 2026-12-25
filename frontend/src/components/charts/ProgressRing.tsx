import { motion } from 'motion/react'
import { chartColors } from './chartStyle'

/** A circular progress meter (0-100). Example: <ProgressRing value={72} label="of weekly goal" /> */
export function ProgressRing({
  value,
  size = 132,
  label,
  color = chartColors[0],
}: {
  value: number
  size?: number
  label?: string
  color?: string
}) {
  const stroke = 11
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const pct = Math.max(0, Math.min(100, value))
  return (
    <div
      style={{ position: 'relative', width: size, height: size }}
      role="img"
      aria-label={`${pct}% ${label ?? ''}`}
    >
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e9edf5" strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - pct / 100) }}
          transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <div className="donut-center">
        <div>
          <strong>{pct}%</strong>
          <small>{label}</small>
        </div>
      </div>
    </div>
  )
}
