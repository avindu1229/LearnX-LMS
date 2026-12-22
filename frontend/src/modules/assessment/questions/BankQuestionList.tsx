import type { Dispatch, SetStateAction } from 'react'
import { Pagination } from '../../../components/Pagination'
import type { Paged } from '../../courses/api/sharedTypes'
import type { Question } from '../api/questionsApi'
import { QuestionActions } from './QuestionActions'
import type { QuestionFilter } from './QuestionFilters'
import { QuestionView } from './QuestionView'

/** What BankQuestionList needs. */
type BankQuestionListProps = {
  p: Paged<Question>
  runAction: (fn: () => Promise<unknown>, done: string) => Promise<void>
  reject: (q: Question) => void
  setEditing: Dispatch<SetStateAction<Question | 'new' | null>>
  setF: Dispatch<SetStateAction<QuestionFilter>>
  filters: QuestionFilter
}

/** One page of questions. */
export function BankQuestionList({ p, runAction, reject, setEditing, setF, filters }: BankQuestionListProps) {
  return (
    <>
      <div className="stack-sm">
        {p.items.map((q) => (
          <QuestionView
            key={q.id}
            q={q}
            actions={
              <QuestionActions question={q} runAction={runAction} reject={reject} setEditing={setEditing} />
            }
          />
        ))}
      </div>
      <Pagination
        page={p.page}
        pageSize={p.pageSize}
        total={p.total}
        onPage={(page) => setF({ ...filters, page })}
      />
    </>
  )
}
