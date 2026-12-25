import { Link } from 'react-router'
import { Badge } from '../../../components/Badge'
import type { Exam } from '../api/examsApi'
import type { AttemptRow } from '../api/markingTypes'

/** One student's attempt with score and status. */
export function AttemptResultRow({ attempt, exam }: { attempt: AttemptRow; exam: Exam }) {
  return (
    <tr>
      <td>
        {attempt.student.fullName}
        <div className="small muted">{attempt.student.studentNumber}</div>
      </td>
      <td>
        <Badge value={attempt.status} />
      </td>
      <td>
        {attempt.score ?? attempt.autoScore} / {exam.totalMarks}
      </td>
      <td>
        {attempt.pendingManual > 0 ? (
          <Badge value="PENDING" label={`${attempt.pendingManual} answers`} />
        ) : (
          '—'
        )}
      </td>
      <td>{attempt.resultStatus ? <Badge value={attempt.resultStatus} /> : '—'}</td>
      <td>
        <Badge
          value={attempt.integrityLevel}
          label={attempt.integrityLevel === 'NORMAL' ? 'Normal' : 'Review recommended'}
        />
      </td>
      <td>
        {attempt.status !== 'IN_PROGRESS' ? (
          <Link className="btn btn-secondary btn-sm" to={`/lecturer/marking/${attempt.attemptId}`}>
            Mark
          </Link>
        ) : null}
      </td>
    </tr>
  )
}
