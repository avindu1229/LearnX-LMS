import type { SetURLSearchParams } from 'react-router'
import { Badge } from '../../../components/Badge'
import type { ClassStudent } from '../api/classApi'
import { trendLabel } from '../shared/progressLabels'

/** What StudentButton needs. */
type StudentButtonProps = {
  student: ClassStudent
  studentId: number
  setParams: SetURLSearchParams
  cid: number
}

/** One student in the list. Click to see more. */
export function StudentButton({ student, studentId, setParams, cid }: StudentButtonProps) {
  return (
    <button
      type="button"
      className={`material clickable${student.studentId === studentId ? ' selected' : ''}`}
      style={{
        textAlign: 'left',
        font: 'inherit',
        background: student.studentId === studentId ? 'var(--brand-soft)' : undefined,
      }}
      onClick={() => setParams({ course: String(cid), student: String(student.studentId) })}
    >
      <span>
        <strong>{student.fullName}</strong>
        <div className="small muted">
          {student.studentNumber} · {trendLabel[student.trend]}
        </div>
      </span>
      <span className="row small">
        {student.overallPercentage != null ? `${student.overallPercentage}%` : '—'}
        {student.weakTopics ? <Badge value="REJECTED" label={`${student.weakTopics} weak`} /> : null}
      </span>
    </button>
  )
}
