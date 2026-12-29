import { StatCard } from '../../../components/StatCard'
import { formatDateTime } from '../../../lib/format'
import type { ExamOverviewPage } from '../api/examOverviewApi'

/** Live overview totals and the nearest scheduled exam, all sourced from the API. */
export function ExamOverviewCards({ summary }: { summary: ExamOverviewPage['summary'] }) {
  const next = summary.nextScheduledTitle && summary.nextScheduledAt
    ? `Next: ${summary.nextScheduledTitle} · ${formatDateTime(summary.nextScheduledAt)}`
    : 'No upcoming exams'
  return (
    <div className="grid-3" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
      <StatCard label="Scheduled exams" value={summary.scheduled} hint={next} />
      <StatCard
        label="Completed exams"
        value={summary.completed}
        tone="green"
        hint={`${summary.completedAwaitingReview} awaiting result review`}
      />
      <StatCard label="Draft exams" value={summary.drafts} tone="amber" hint="Continue when you're ready" />
    </div>
  )
}
