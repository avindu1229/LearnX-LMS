import '../analytics-topics.css'
import '../styles/ring.css'
import type { TopicStatus } from '../api/progressApi'

/** What RateBar needs. `text` is shown on the right. Without a `status` the bar is blue. */
type RateBarProps = { label: string; percent: number; text?: string; status?: TopicStatus | null }

/** A name, a number and a thin bar. */
export function RateBar({ label, percent, text = `${percent}%`, status }: RateBarProps) {
  const width = Math.max(0, Math.min(100, percent))
  return (
    <div className="rate">
      <div className="rate-head">
        <strong>{label}</strong>
        <span>{text}</span>
      </div>
      <div className="bar">
        <div className={`bar-fill bar-${status?.toLowerCase() ?? 'plain'}`} style={{ width: `${width}%` }} />
      </div>
    </div>
  )
}
