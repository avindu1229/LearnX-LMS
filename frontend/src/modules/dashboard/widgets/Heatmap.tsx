import { Flame } from 'lucide-react'
import { motion } from 'motion/react'

/** Coloured squares for 16 weeks. A darker square means more activity on that day. */
export function Heatmap({
  weeks,
  unit,
  label,
  side,
}: {
  weeks: number[][]
  unit: string
  label: string
  side: { value: number; text: string }
}) {
  const total = weeks.flat().reduce((a, b) => a + b, 0)
  const max = Math.max(1, ...weeks.flat())
  const level = (v: number) => (v === 0 ? 0 : Math.min(4, Math.ceil((v / max) * 4)))
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
  return (
    <div className="heat">
      <div className="heat-summary">
        <div>
          <strong>{total}</strong>
          <small className="muted">{unit} in 16 weeks</small>
        </div>
        <div>
          <strong>
            <Flame size={16} className="heat-flame" />
            {side.value}
          </strong>
          <small className="muted">{side.text}</small>
        </div>
      </div>
      <div className="heat-grid" role="img" aria-label={`${label}: ${total} ${unit} in the last 16 weeks`}>
        {weeks.map((week, w) => (
          <div key={w} className="heat-col">
            {week.map((v, d) => (
              <motion.span
                key={d}
                className={`heat-cell l${level(v)}`}
                title={`${days[d]}, ${15 - w === 0 ? 'this week' : `${15 - w} week(s) ago`}: ${v} ${unit}`}
                initial={{ opacity: 0, scale: 0.4 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.2 + w * 0.03 + d * 0.01, duration: 0.3 }}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="heat-legend">
        <span>Less</span>
        {[0, 1, 2, 3, 4].map((l) => (
          <span key={l} className={`heat-cell l${l}`} />
        ))}
        <span>More</span>
      </div>
    </div>
  )
}
