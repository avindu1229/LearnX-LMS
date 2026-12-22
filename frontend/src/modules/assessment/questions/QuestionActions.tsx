import { Archive, Check, Pencil, Trash2, X } from 'lucide-react'
import type { Dispatch, SetStateAction } from 'react'
import { Button } from '../../../components/Button'
import { type Question, questionsApi } from '../api/questionsApi'

/** What QuestionActions needs. */
type QuestionActionsProps = {
  question: Question
  runAction: (fn: () => Promise<unknown>, done: string) => Promise<void>
  reject: (q: Question) => void
  setEditing: Dispatch<SetStateAction<Question | 'new' | null>>
}

/** The buttons next to a question: edit, approve, reject and so on. */
export function QuestionActions({ question, runAction, reject, setEditing }: QuestionActionsProps) {
  return (
    <>
      {question.status !== 'APPROVED' && question.status !== 'ARCHIVED' ? (
        <Button
          className="btn-sm"
          variant="secondary"
          onClick={() => runAction(() => questionsApi.setQuestionStatus(question.id, 'APPROVED'), 'Approved')}
        >
          <Check size={14} /> Approve
        </Button>
      ) : null}
      {question.status === 'DRAFT' ? (
        <Button className="btn-sm" variant="ghost" onClick={() => reject(question)}>
          <X size={14} /> Reject
        </Button>
      ) : null}
      <Button className="btn-sm" variant="ghost" aria-label="Edit" onClick={() => setEditing(question)}>
        <Pencil size={14} />
      </Button>
      {question.status !== 'ARCHIVED' ? (
        <Button
          className="btn-sm"
          variant="ghost"
          aria-label="Archive"
          onClick={() => runAction(() => questionsApi.setQuestionStatus(question.id, 'ARCHIVED'), 'Archived')}
        >
          <Archive size={14} />
        </Button>
      ) : null}
      {(question.status === 'DRAFT' || question.status === 'REJECTED') && question.usedInExams === 0 ? (
        <Button
          className="btn-sm"
          variant="ghost"
          aria-label="Delete"
          onClick={() => runAction(() => questionsApi.deleteQuestion(question.id), 'Deleted')}
        >
          <Trash2 size={14} />
        </Button>
      ) : null}
    </>
  )
}
