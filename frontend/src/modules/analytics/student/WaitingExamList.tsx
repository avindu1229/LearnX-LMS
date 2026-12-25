import { Hourglass } from 'lucide-react'
import type { WaitingExam } from '../api/marksApi'
import { shortDate } from '../shared/dates'
import '../styles/marks.css'
import { markKinds } from './markKinds'

/** Exams I finished that have no mark yet. The mark comes by itself after the lecturer releases it. */
export function WaitingExamList({ exams }: { exams: WaitingExam[] }) {
  if (exams.length === 0) return null
  return (
    <ul className="waiting-exams">
      {exams.map((exam) => (
        <li key={exam.attemptId}>
          <Hourglass size={16} aria-hidden />
          <div>
            <strong>{exam.title}</strong>
            <small>
              {markKinds[exam.kind].label}, done on {shortDate(exam.submittedAt)}. The mark appears here when
              your lecturer releases it.
            </small>
          </div>
        </li>
      ))}
    </ul>
  )
}
