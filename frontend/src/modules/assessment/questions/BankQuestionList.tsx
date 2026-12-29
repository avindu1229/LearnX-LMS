import type { Dispatch, SetStateAction } from 'react'
import { Badge } from '../../../components/Badge'
import { Pagination } from '../../../components/Pagination'
import type { Paged } from '../../courses/api/sharedTypes'
import { typeLabel, type Question } from '../api/questionsApi'
import { QuestionActions } from './QuestionActions'
import type { QuestionFilter } from './QuestionFilters'

/** What BankQuestionList needs. */
type BankQuestionListProps = {
  p: Paged<Question>
  onView: (q: Question) => void
  onEdit: (q: Question) => void
  onReview: (q: Question) => void
  setF: Dispatch<SetStateAction<QuestionFilter>>
  filters: QuestionFilter
}

/** One page of questions in a responsive table. */
export function BankQuestionList({ p, onView, onEdit, onReview, setF, filters }: BankQuestionListProps) {
  const first = p.total === 0 ? 0 : (p.page - 1) * p.pageSize + 1
  const last = Math.min(p.page * p.pageSize, p.total)

  return (
    <div className="question-bank-table-card">
      <div className="question-bank-table-scroll">
        <table className="question-bank-table">
          <thead>
            <tr>
              <th scope="col">Question</th>
              <th scope="col">Topic</th>
              <th scope="col">Type</th>
              <th scope="col">Difficulty</th>
              <th scope="col">Status</th>
              <th scope="col">Action</th>
            </tr>
          </thead>
          <tbody>
            {p.items.length === 0 ? (
              <tr>
                <td className="question-bank-empty" colSpan={6}>No questions match these filters.</td>
              </tr>
            ) : p.items.map((q) => (
              <tr key={q.id}>
                <td>
                  <span className="question-bank-id">Q-{q.id}</span>
                  <span className="question-bank-text">{q.text}</span>
                </td>
                <td>{q.topicName}</td>
                <td>{typeLabel(q.type)}</td>
                <td><Badge value={q.difficulty} /></td>
                <td><Badge value={q.status} /></td>
                <td>
                  <QuestionActions question={q} onView={onView} onEdit={onEdit} onReview={onReview} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="question-bank-table-footer">
        <span className="muted small">Showing {first}–{last} of {p.total} records</span>
        <Pagination
          page={p.page}
          pageSize={p.pageSize}
          total={p.total}
          onPage={(page) => setF({ ...filters, page })}
        />
      </div>
    </div>
  )
}
