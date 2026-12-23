import { Award, CalendarClock, Clock } from 'lucide-react'
import { Link } from 'react-router'
import { Badge } from '../../../components/Badge'
import { formatDateTime, humanize } from '../../../lib/format'
import type { StudentExam } from '../api/takeExamApi'
import { relTime } from '../shared/examTime'

/** One exam in the list. */
export function ExamCard({ e }: { e: StudentExam }) {
  const open = e.status === 'SCHEDULED' && e.phase === 'OPEN' && e.canStart
  return (
    <div className={`exam-card${open ? ' open' : ''}`}>
      <div className="row-between">
        <Badge value={e.status === 'CANCELLED' ? 'CANCELLED' : (e.phase ?? e.status)} />
        <span className="small muted">{humanize(e.examType)}</span>
      </div>
      <strong>{e.title}</strong>
      <span className="small muted">{e.courseTitle}</span>
      <div className="meta">
        <span>
          <Clock size={14} /> {e.durationMinutes} min
        </span>
        <span>{e.questionCount} questions</span>
        <span>{e.totalMarks} marks</span>
      </div>
      {e.startsAt ? (
        <span className="small">
          <CalendarClock size={14} /> {formatDateTime(e.startsAt)}{' '}
          {e.phase === 'UPCOMING' ? `(${relTime(e.startsAt)})` : ''}
        </span>
      ) : null}
      {e.status === 'CANCELLED' ? (
        <span className="small" style={{ color: 'var(--red)' }}>
          Cancelled: {e.cancelReason}
        </span>
      ) : null}
      <span className="small muted">
        Attempts used: {e.attemptsUsed} / {e.allowedAttempts}
      </span>
      {open ? (
        <Link className="btn btn-primary" to={`/student/exams/${e.id}/take`}>
          {e.activeAttemptId ? 'Resume exam' : 'Start exam'}
        </Link>
      ) : null}
      {e.resultId ? (
        <Link className="btn btn-secondary" to={`/student/results/${e.resultId}`}>
          <Award size={15} /> See result
        </Link>
      ) : null}
    </div>
  )
}
