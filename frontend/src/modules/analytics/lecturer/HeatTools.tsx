import { statusLabel } from '../shared/progressLabels'
import { toneOf } from '../shared/TopicBadges'
import '../styles/heatmap.css'
import type { HeatOrder } from './heatNumbers'

/** The levels from weak to strong. */
const levels = ['WEAK', 'NEEDS_IMPROVEMENT', 'GOOD', 'STRONG'] as const

/** The two ways to sort the students. */
const orders: { id: HeatOrder; text: string }[] = [
  { id: 'weakest', text: 'Weakest first' },
  { id: 'name', text: 'By name' },
]

/** What the colours mean, and the buttons to sort the students. */
export function HeatTools({ order, setOrder }: { order: HeatOrder; setOrder: (order: HeatOrder) => void }) {
  return (
    <div className="topic-heat-tools">
      <div className="topic-heat-legend" aria-label="What the colours mean">
        {levels.map((level) => (
          <span key={level} className={`badge ${toneOf(level)}`}>
            {statusLabel[level]}
          </span>
        ))}
        <span className="badge tone-none">No result</span>
      </div>
      <div className="choices" role="group" aria-label="Sort the students">
        {orders.map((o) => (
          <button
            key={o.id}
            type="button"
            className={`chip ${o.id === order ? 'on' : ''}`}
            aria-pressed={o.id === order}
            onClick={() => setOrder(o.id)}
          >
            {o.text}
          </button>
        ))}
      </div>
    </div>
  )
}
