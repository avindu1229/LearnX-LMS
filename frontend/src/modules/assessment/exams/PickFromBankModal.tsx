import type { Dispatch, SetStateAction } from 'react'
import { Link } from 'react-router'
import { Button } from '../../../components/Button'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import { Modal } from '../../../components/Modal'
import type { ApiState } from '../../../lib/useApi'
import type { Paged } from '../../courses/api/sharedTypes'
import { type Question, typeLabel } from '../api/questionsApi'

/** What PickFromBankModal needs. */
type PickFromBankModalProps = {
  picking: boolean
  setPicking: Dispatch<SetStateAction<boolean>>
  bank: ApiState<Paged<Question> | null>
  current: { questionId: number; marks: number }[]
  save: (list: { questionId: number; marks?: number }[]) => Promise<void>
}

/** Pick approved questions from the question bank. */
export function PickFromBankModal({ picking, setPicking, bank, current, save }: PickFromBankModalProps) {
  return (
    <Modal open={picking} wide title="Approved questions" onClose={() => setPicking(false)}>
      <Loader state={bank}>
        {(p) =>
          !p ? null : p.items.length === 0 ? (
            <EmptyState title="No approved questions">
              Approve questions in the <Link to="/lecturer/questions">question bank</Link> first.
            </EmptyState>
          ) : (
            <div className="stack-sm">
              {p.items.map((q) => {
                const added = current.some((c) => c.questionId === q.id)
                return (
                  <div key={q.id} className="material">
                    <div>
                      <div>{q.text}</div>
                      <div className="small muted">
                        {typeLabel(q.type)} · {q.difficulty.toLowerCase()} · {q.marks} marks · {q.topicName}
                      </div>
                    </div>
                    <Button
                      className="btn-sm"
                      variant={added ? 'ghost' : 'secondary'}
                      disabled={added}
                      onClick={() => save([...current, { questionId: q.id }])}
                    >
                      {added ? 'Added' : 'Add'}
                    </Button>
                  </div>
                )
              })}
            </div>
          )
        }
      </Loader>
    </Modal>
  )
}
