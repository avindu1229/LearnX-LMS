import { TrendingDown, TrendingUp } from 'lucide-react'
import {
  statusLabel,
  type Priority,
  type Recommendation,
  type TopicPerformance,
  type TopicStatus,
} from './api'
import './analytics.css'

const statusTone: Record<TopicStatus, string> = {
  WEAK: 'red',
  NEEDS_IMPROVEMENT: 'amber',
  GOOD: 'blue',
  STRONG: 'green',
}
const priorityTone: Record<Priority, string> = { HIGH: 'red', MEDIUM: 'amber', LOW: 'gray' }

export function StatusBadge({ status }: { status: TopicStatus }) {
  return <span className={`badge badge-${statusTone[status]}`}>{statusLabel[status]}</span>
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  return (
    <span className={`badge badge-${priorityTone[priority]}`}>
      {priority.charAt(0) + priority.slice(1).toLowerCase()} priority
    </span>
  )
}

export function Change({ value }: { value?: number | null }) {
  if (value == null || value === 0) return null
  return (
    <span className={`trend ${value > 0 ? 'trend-up' : 'trend-down'}`}>
      {value > 0 ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
      {Math.abs(value)}
    </span>
  )
}

export function TopicRow({
  name,
  sub,
  percent,
  status,
  extra,
  onClick,
}: {
  name: string
  sub?: string
  percent: number
  status: TopicStatus
  extra?: React.ReactNode
  onClick?: () => void
}) {
  return (
    <div
      className={`topic-row${onClick ? ' clickable' : ''}`}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={(e) => {
        if (onClick && (e.key === 'Enter' || e.key === ' ')) onClick()
      }}
    >
      <div className="topic-name">
        <strong>{name}</strong>
        {sub ? <small>{sub}</small> : null}
      </div>
      <div className="bar" role="img" aria-label={`${name}: ${percent}%`}>
        <div
          className={`bar-fill bar-${status.toLowerCase()}`}
          style={{ width: `${Math.max(2, percent)}%` }}
        />
      </div>
      <div className="topic-score">
        <strong>{percent}%</strong>
        <StatusBadge status={status} />
        {extra}
      </div>
    </div>
  )
}

export function TopicList({
  topics,
  onOpen,
}: {
  topics: TopicPerformance[]
  onOpen?: (t: TopicPerformance) => void
}) {
  return (
    <>
      {topics.map((t) => (
        <TopicRow
          key={t.topicId}
          name={t.topicName}
          sub={`${t.courseTitle} · ${t.questionsCorrect}/${t.questionsAttempted} correct`}
          percent={t.percentage}
          status={t.status}
          extra={<Change value={t.change} />}
          onClick={onOpen ? () => onOpen(t) : undefined}
        />
      ))}
    </>
  )
}

export function RecommendationItem({ rec, actions }: { rec: Recommendation; actions?: React.ReactNode }) {
  return (
    <div className="rec">
      <div className="rec-head">
        <strong>{rec.topicName}</strong>
        <PriorityBadge priority={rec.priority} />
      </div>
      <p>{rec.reason}</p>
      {rec.resources.length ? (
        <div className="row small">
          {rec.resources.slice(0, 3).map((r) => (
            <a key={`${r.kind}${r.id}`} href={r.link}>
              {r.title}
            </a>
          ))}
        </div>
      ) : null}
      {actions ? <div className="row">{actions}</div> : null}
    </div>
  )
}

export function ReadinessRing({ score }: { score: number }) {
  return (
    <div className="ring" style={{ ['--p' as string]: score }} role="img" aria-label={`Readiness ${score}%`}>
      <span>{Math.round(score)}%</span>
    </div>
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
