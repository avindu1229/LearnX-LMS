import { CalendarClock } from 'lucide-react'
import { EmptyState } from '../../../components/Messages'
import type { ExamOverviewItem } from '../api/examOverviewApi'
import { ExamOverviewRow } from './ExamOverviewRow'

/** The compact table used by the overview, including a helpful filtered-empty state. */
export function ExamOverviewTable({ items }: { items: ExamOverviewItem[] }) {
  if (items.length === 0)
    return <EmptyState title="No exams match these filters" icon={CalendarClock}>Clear or change a filter to see more exams.</EmptyState>

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Exam</th><th>Scheduled</th><th>Questions</th><th>Submissions</th><th>Status</th><th>Action</th>
          </tr>
        </thead>
        <tbody>{items.map((exam) => <ExamOverviewRow key={exam.id} exam={exam} />)}</tbody>
      </table>
    </div>
  )
}
