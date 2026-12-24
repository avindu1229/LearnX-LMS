import { TrendingDown, TrendingUp } from 'lucide-react'
import '../analytics-topics.css'
import '../analytics-cards.css'
import { type Priority, type TopicStatus } from '../api/progressApi'
import { statusLabel } from './progressLabels'

/** The colour of each topic status. */
const statusTone: Record<TopicStatus, string> = {
  WEAK: 'red',
  NEEDS_IMPROVEMENT: 'amber',
  GOOD: 'blue',
  STRONG: 'green',
}

/** The colour of each priority. */
const priorityTone: Record<Priority, string> = { HIGH: 'red', MEDIUM: 'amber', LOW: 'gray' }

/** Weak, needs work, good or strong. */
export function StatusBadge({ status }: { status: TopicStatus }) {
  return <span className={`badge badge-${statusTone[status]}`}>{statusLabel[status]}</span>
}

/** High, medium or low. */
export function PriorityBadge({ priority }: { priority: Priority }) {
  return (
    <span className={`badge badge-${priorityTone[priority]}`}>
      {priority.charAt(0) + priority.slice(1).toLowerCase()} priority
    </span>
  )
}

/** How many percent better or worse than before. */
export function Change({ value }: { value?: number | null }) {
  if (value == null || value === 0) return null
  return (
    <span className={`trend ${value > 0 ? 'trend-up' : 'trend-down'}`}>
      {value > 0 ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
      {Math.abs(value)}
    </span>
  )
}

/** Colour class for a heatmap cell. */
export const toneOf = (status?: TopicStatus | null) =>
  status === 'WEAK'
    ? 'tone-weak'
    : status === 'NEEDS_IMPROVEMENT'
      ? 'tone-needs'
      : status === 'GOOD'
        ? 'tone-good'
        : status === 'STRONG'
          ? 'tone-strong'
          : 'tone-none'
