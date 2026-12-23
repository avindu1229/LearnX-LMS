import type { Dispatch, ReactNode, SetStateAction } from 'react'
import { SelectField, TextField } from '../../../components/FormFields'
import type { ApiState } from '../../../lib/useApi'
import type { Topic } from '../../courses/api/coursesApi'
import { type Difficulty, type Lang, LANGS } from '../../courses/api/sharedTypes'
import { QUESTION_TYPES } from '../api/questionsApi'

/** What the lecturer asks the AI for. */
export type DraftRequest = {
  topicId: number
  type: string
  difficulty: Difficulty
  count: number
  language: Lang
  focus: string
}

/** What DraftOptions needs. */
type DraftOptionsProps = {
  picker: ReactNode
  topicId: number
  setRequest: Dispatch<SetStateAction<DraftRequest>>
  request: DraftRequest
  topics: ApiState<Topic[]>
}

/** What kind of questions the AI should write. */
export function DraftOptions({ picker, topicId, setRequest, request, topics }: DraftOptionsProps) {
  return (
    <div className="form-row">
      {picker}
      <SelectField
        label="Topic"
        value={topicId}
        onChange={(e) => setRequest({ ...request, topicId: Number(e.target.value) })}
      >
        {(topics.data ?? []).map((t) => (
          <option key={t.id} value={t.id}>
            {t.name}
          </option>
        ))}
      </SelectField>
      <SelectField
        label="Type"
        value={request.type}
        onChange={(e) => setRequest({ ...request, type: e.target.value })}
      >
        <option value="">Mixed</option>
        {QUESTION_TYPES.slice(0, 4).map((t) => (
          <option key={t.value} value={t.value}>
            {t.label}
          </option>
        ))}
      </SelectField>
      <SelectField
        label="Difficulty"
        value={request.difficulty}
        onChange={(e) => setRequest({ ...request, difficulty: e.target.value as Difficulty })}
      >
        <option value="EASY">Easy</option>
        <option value="MEDIUM">Medium</option>
        <option value="HARD">Hard</option>
      </SelectField>
      <TextField
        label="How many"
        type="number"
        min={1}
        max={10}
        value={request.count}
        onChange={(e) => setRequest({ ...request, count: Number(e.target.value) })}
      />
      <SelectField
        label="Language"
        value={request.language}
        onChange={(e) => setRequest({ ...request, language: e.target.value as Lang })}
      >
        {LANGS.map((l) => (
          <option key={l.value} value={l.value}>
            {l.label}
          </option>
        ))}
      </SelectField>
    </div>
  )
}
