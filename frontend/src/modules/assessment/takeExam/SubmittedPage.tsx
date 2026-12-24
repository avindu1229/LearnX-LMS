import { CheckCircle2 } from 'lucide-react'
import { useEffect } from 'react'
import { Link } from 'react-router'
import { Card } from '../../../components/Card'
import { EmptyState } from '../../../components/Messages'
import { PageHeader } from '../../../components/PageHeader'
import { formatDateTime } from '../../../lib/format'
import { celebrate } from '../../../lib/notify'
import type { Attempt } from '../api/takeExamApi'

/** The page after the exam is handed in. */
export function Submitted({ attempt }: { attempt: Attempt }) {
  useEffect(() => {
    celebrate()
  }, [])
  return (
    <>
      <PageHeader title={attempt.examTitle} />
      <Card>
        <EmptyState
          title={
            attempt.status === 'AUTO_SUBMITTED' ? 'Time is up: your answers were submitted' : 'Exam submitted'
          }
          icon={CheckCircle2}
        >
          Submitted {attempt.submittedAt ? formatDateTime(attempt.submittedAt) : ''}. Your lecturer will
          release the result after marking; you will get a notification.
        </EmptyState>
        <div className="row" style={{ justifyContent: 'center' }}>
          <Link className="btn btn-secondary" to="/student/exams">
            Back to my exams
          </Link>
        </div>
      </Card>
    </>
  )
}
