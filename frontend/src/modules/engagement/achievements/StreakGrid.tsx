import { formatDate } from '../../../lib/format'

/** 12 weeks of learning days, like a GitHub contribution grid. Darker = more activities that day. */
export function StreakGrid({ days }: { days: { date: string; activities: number }[] }) {
  const level = (n: number) => (n === 0 ? 0 : n < 2 ? 1 : n < 4 ? 2 : 3)
  return (
    <div className="streak-grid" role="img" aria-label="Learning days in the last 12 weeks">
      {days.map((d) => (
        <span
          key={d.date}
          className={`streak-cell l${level(d.activities)}`}
          title={`${formatDate(d.date)}: ${d.activities} activities`}
        />
      ))}
    </div>
  )
}
