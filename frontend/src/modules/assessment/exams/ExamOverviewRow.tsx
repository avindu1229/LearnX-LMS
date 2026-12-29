import { Link } from 'react-router'
import { Badge } from '../../../components/Badge'
import { formatDateTime, humanize } from '../../../lib/format'
import type { ExamOverviewItem } from '../api/examOverviewApi'

/** One overview row; result counts choose the action without changing exam status. */
export function ExamOverviewRow({ exam }: { exam: ExamOverviewItem }) {
  const action = exam.status === 'DRAFT'
    ? { label: 'Continue Editing', href: `/lecturer/exams/${exam.id}` }
    : exam.unreleasedResultCount > 0
      ? { label: 'Open Marking', href: `/lecturer/marking?examId=${exam.id}` }
      : exam.releasedResultCount > 0
        ? { label: 'View Results', href: `/lecturer/marking?examId=${exam.id}` }
        : exam.status === 'SCHEDULED' && exam.phase === 'UPCOMING'
          ? { label: 'Configure Exam', href: `/lecturer/exams/${exam.id}` }
          : { label: 'View Exam', href: `/lecturer/exams/${exam.id}` }

  // This result label appears only when no result remains unreleased; category tabs still use exam phase.
  const displayedStatus = exam.status === 'SCHEDULED' && exam.phase === 'CLOSED'
    && exam.releasedResultCount > 0 && exam.unreleasedResultCount === 0
    ? 'RELEASED'
    : exam.phase ?? exam.status

  return (
    <tr>
      <td>
        <Link to={`/lecturer/exams/${exam.id}`}><strong>{exam.title}</strong></Link>
        <div className="small muted">{exam.courseTitle} · {humanize(exam.examType)}</div>
      </td>
      <td className="small">{exam.startsAt ? formatDateTime(exam.startsAt) : 'Not scheduled'}</td>
      <td>{exam.questionCount} / {exam.totalMarks} marks</td>
      <td>{exam.submittedStudentCount} / {exam.eligibleStudentCount}</td>
      <td><Badge value={displayedStatus} label={statusLabel(displayedStatus)} /></td>
      <td><Link className="small" to={action.href}>{action.label}</Link></td>
    </tr>
  )
}

/** Figma phase labels with the shared badge's existing tone mapping. */
function statusLabel(status: string) {
  switch (status) {
    case 'UPCOMING': return 'Scheduled'
    case 'OPEN': return 'In Progress'
    case 'CLOSED': return 'Completed'
    default: return humanize(status)
  }
}
