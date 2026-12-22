import { Check, Pencil, X } from 'lucide-react'
import type { Dispatch, SetStateAction } from 'react'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import type { Question } from '../api/questionsApi'
import { QuestionView } from '../questions/QuestionView'

/** What ReviewDraftsCard needs. */
type ReviewDraftsCardProps = {
  approveAll: () => Promise<void>
  drafts: Question[]
  setStatus: (q: Question, status: string) => Promise<void>
  setEditing: Dispatch<SetStateAction<Question | null>>
}

/** The AI's questions. The lecturer checks each one. */
export function ReviewDraftsCard({ approveAll, drafts, setStatus, setEditing }: ReviewDraftsCardProps) {
  return (
    <Card
      title="Review the drafts"
      actions={
        <Button className="btn-sm" variant="secondary" onClick={approveAll}>
          <Check size={14} /> Approve all drafts
        </Button>
      }
    >
      <div className="stack-sm">
        {drafts.map((q) => (
          <QuestionView
            key={q.id}
            q={q}
            actions={
              q.status === 'DRAFT' ? (
                <>
                  <Button className="btn-sm" variant="secondary" onClick={() => setStatus(q, 'APPROVED')}>
                    <Check size={14} /> Approve
                  </Button>
                  <Button className="btn-sm" variant="ghost" onClick={() => setEditing(q)}>
                    <Pencil size={14} /> Edit
                  </Button>
                  <Button className="btn-sm" variant="ghost" onClick={() => setStatus(q, 'REJECTED')}>
                    <X size={14} /> Reject
                  </Button>
                </>
              ) : null
            }
          />
        ))}
      </div>
    </Card>
  )
}
