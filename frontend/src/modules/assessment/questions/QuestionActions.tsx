import { Button } from '../../../components/Button'
import type { Question } from '../api/questionsApi'

/** Actions shown in the question table. Detailed actions remain available in the question dialog. */
export function QuestionActions({
  question,
  onView,
  onEdit,
  onReview,
}: {
  question: Question
  onView: (q: Question) => void
  onEdit: (q: Question) => void
  onReview: (q: Question) => void
}) {
  if (question.status === 'DRAFT') {
    return (
      <Button className="btn-sm question-table-action" variant="ghost" onClick={() => onReview(question)}>
        Review Draft
      </Button>
    )
  }
  if (question.status === 'REJECTED') {
    return (
      <Button className="btn-sm question-table-action" variant="ghost" onClick={() => onEdit(question)}>
        Edit Question
      </Button>
    )
  }
  return (
    <Button className="btn-sm question-table-action" variant="ghost" onClick={() => onView(question)}>
      View Question
    </Button>
  )
}
