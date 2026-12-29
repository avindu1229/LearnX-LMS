import type { ReactNode } from 'react'
import { Card } from '../../../components/Card'
import { SelectField, TextField } from '../../../components/FormFields'
import type { ApiState } from '../../../lib/useApi'
import type { Topic } from '../../courses/api/coursesApi'
import { LANGS } from '../../courses/api/sharedTypes'
import { QUESTION_TYPES } from '../api/questionsApi'

/** What the lecturer looks for in the question bank. */
export type QuestionFilter = {
  topicId: number
  type: string
  difficulty: string
  status: string
  language: string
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

/** Search and filter the questions displayed in the bank. */
export function QuestionFilters({ picker, filters, changeFilter, topics }: QuestionFiltersProps) {
  return (
    <Card className="question-bank-filters">
      <TextField
        label="Search question text"
        placeholder="Search question text"
        value={filters.search}
        onChange={(e) => changeFilter({ search: e.target.value })}
      />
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
        label="Difficulty"
        value={filters.difficulty}
        onChange={(e) => changeFilter({ difficulty: e.target.value })}
      >
        <option value="">All difficulties</option>
        <option value="EASY">Easy</option>
        <option value="MEDIUM">Medium</option>
        <option value="HARD">Hard</option>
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
        <option value="DRAFT">Draft</option>
        <option value="APPROVED">Approved</option>
        <option value="REJECTED">Rejected</option>
        <option value="ARCHIVED">Archived</option>
      </SelectField>
      <SelectField
        label="Language"
        value={filters.language}
        onChange={(e) => changeFilter({ language: e.target.value })}
      >
        <option value="">All languages</option>
        {LANGS.map((lang) => (
          <option key={lang.value} value={lang.value}>
            {lang.label}
          </option>
        ))}
      </SelectField>
    </Card>
  )
}
