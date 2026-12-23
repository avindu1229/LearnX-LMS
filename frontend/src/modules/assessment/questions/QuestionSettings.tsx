import { SelectField, TextField } from '../../../components/FormFields'
import type { ApiState } from '../../../lib/useApi'
import type { Topic } from '../../courses/api/coursesApi'
import { type Difficulty, type Lang, LANGS } from '../../courses/api/sharedTypes'
import { QUESTION_TYPES, type QuestionInput, type QuestionType } from '../api/questionsApi'

/** What QuestionSettings needs. */
type QuestionSettingsProps = {
  topicId: number
  change: (patch: Partial<QuestionInput>) => void
  topics: ApiState<Topic[]>
  values: QuestionInput
}

/** Topic, type, difficulty, marks and language. */
export function QuestionSettings({ topicId, change, topics, values }: QuestionSettingsProps) {
  return (
    <div className="form-row">
      <SelectField
        label="Topic"
        value={topicId}
        onChange={(e) => change({ topicId: Number(e.target.value) })}
      >
        {(topics.data ?? []).map((t) => (
          <option key={t.id} value={t.id}>
            {t.name}
          </option>
        ))}
      </SelectField>
      <SelectField
        label="Type"
        value={values.type}
        onChange={(e) => change({ type: e.target.value as QuestionType })}
      >
        {QUESTION_TYPES.map((t) => (
          <option key={t.value} value={t.value}>
            {t.label}
          </option>
        ))}
      </SelectField>
      <SelectField
        label="Difficulty"
        value={values.difficulty}
        onChange={(e) => change({ difficulty: e.target.value as Difficulty })}
      >
        <option value="EASY">Easy</option>
        <option value="MEDIUM">Medium</option>
        <option value="HARD">Hard</option>
      </SelectField>
      <TextField
        label="Marks"
        type="number"
        min={0.5}
        max={100}
        step={0.5}
        value={values.marks}
        onChange={(e) => change({ marks: Number(e.target.value) })}
      />
      <SelectField
        label="Language"
        value={values.language}
        onChange={(e) => change({ language: e.target.value as Lang })}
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
