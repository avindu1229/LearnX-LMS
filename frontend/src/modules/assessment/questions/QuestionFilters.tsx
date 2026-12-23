import type { ReactNode } from 'react'
import { Card } from '../../../components/Card'
import { SelectField, TextField } from '../../../components/FormFields'
import type { ApiState } from '../../../lib/useApi'
import type { Topic } from '../../courses/api/coursesApi'
import { QUESTION_TYPES } from '../api/questionsApi'

/** What the lecturer looks for in the question bank. */
export type QuestionFilter = {
  topicId: number
  type: string
  difficulty: string
  status: string
  search: string
  page: number
}

/** What QuestionFilters needs. */
type QuestionFiltersProps = {
  picker: ReactNode
  filters: QuestionFilter
  changeFilter: (patch: Partial<QuestionFilter>) => void
  topics: ApiState<Topic[]>
}

/** Search the question bank by topic, type, difficulty and status. */
export function QuestionFilters({ picker, filters, changeFilter, topics }: QuestionFiltersProps) {
  return (
    <Card>
      <div className="form-row">
        {picker}
        <SelectField
          label="Topic"
          value={filters.topicId}
          onChange={(e) => changeFilter({ topicId: Number(e.target.value) })}
        >
          <option value={0}>All topics</option>
          {(topics.data ?? []).map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </SelectField>
        <SelectField
          label="Type"
          value={filters.type}
          onChange={(e) => changeFilter({ type: e.target.value })}
        >
          <option value="">All types</option>
          {QUESTION_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </SelectField>
        <SelectField
          label="Status"
          value={filters.status}
          onChange={(e) => changeFilter({ status: e.target.value })}
        >
          <option value="">Not archived</option>
          <option value="DRAFT">Draft (to review)</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
          <option value="ARCHIVED">Archived</option>
        </SelectField>
        <TextField
          label="Search"
          placeholder="Words in the question"
          value={filters.search}
          onChange={(e) => changeFilter({ search: e.target.value })}
        />
      </div>
    </Card>
  )
}
