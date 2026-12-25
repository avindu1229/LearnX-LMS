import type { TopicPerformance, TopicStatus } from '../api/progressApi'
import { Change, StatusBadge } from './TopicBadges'

/** One topic with its percentage as a bar. */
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

/** A list of topics. The course is only named when there is more than one. */
export function TopicList({
  topics,
  onOpen,
}: {
  topics: TopicPerformance[]
  onOpen?: (t: TopicPerformance) => void
}) {
  const manyCourses = new Set(topics.map((t) => t.courseId)).size > 1
  return (
    <>
      {topics.map((t) => (
        <TopicRow
          key={t.topicId}
          name={t.topicName}
          sub={`${manyCourses ? `${t.courseTitle}, ` : ''}${t.questionsCorrect} of ${t.questionsAttempted} correct`}
          percent={t.percentage}
          status={t.status}
          extra={<Change value={t.change} />}
          onClick={onOpen ? () => onOpen(t) : undefined}
        />
      ))}
    </>
  )
}
