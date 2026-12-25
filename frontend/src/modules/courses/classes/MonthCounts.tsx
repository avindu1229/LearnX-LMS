import type { Month } from '../api/monthsApi'
import { type ItemType, lessonLook } from '../month/lessonLook'

/** How many live classes, recordings, tutes and papers a month has. A type with nothing is not shown. */
export function MonthCounts({ month }: { month: Month }) {
  const counts: { type: ItemType; count: number }[] = [
    { type: 'LIVE' as const, count: month.liveClasses },
    { type: 'RECORDING' as const, count: month.recordings },
    { type: 'TUTE' as const, count: month.tutes },
    { type: 'PAPER' as const, count: month.papers },
  ].filter((item) => item.count > 0)
  if (counts.length === 0) return <small>No lessons yet</small>
  return (
    <span className="month-counts">
      {counts.map(({ type, count }) => {
        const { icon: Icon, name, many, tone } = lessonLook[type]
        return (
          <span key={type} className={tone}>
            <Icon size={14} /> {count} {(count === 1 ? name : many).toLowerCase()}
          </span>
        )
      })}
    </span>
  )
}
