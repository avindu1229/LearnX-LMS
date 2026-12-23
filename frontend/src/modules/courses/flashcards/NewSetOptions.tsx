import type { Dispatch, SetStateAction } from 'react'
import { SelectField, TextField } from '../../../components/FormFields'
import type { ApiState } from '../../../lib/useApi'
import type { Topic } from '../api/coursesApi'
import { type Lang, LANGS } from '../api/sharedTypes'

/** What NewSetOptions needs. */
type NewSetOptionsProps = {
  topicId: number
  setTopicId: Dispatch<SetStateAction<number>>
  topics: ApiState<Topic[]>
  language: Lang
  setLanguage: Dispatch<SetStateAction<Lang>>
  count: number
  setCount: Dispatch<SetStateAction<number>>
}

/** Topic, language and number of cards. */
export function NewSetOptions({
  topicId,
  setTopicId,
  topics,
  language,
  setLanguage,
  count,
  setCount,
}: NewSetOptionsProps) {
  return (
    <div className="form-row">
      <SelectField label="Topic" value={topicId} onChange={(e) => setTopicId(Number(e.target.value))}>
        {(topics.data ?? []).map((t) => (
          <option key={t.id} value={t.id}>
            {t.name}
          </option>
        ))}
      </SelectField>
      <SelectField label="Language" value={language} onChange={(e) => setLanguage(e.target.value as Lang)}>
        {LANGS.map((l) => (
          <option key={l.value} value={l.value}>
            {l.label}
          </option>
        ))}
      </SelectField>
      <TextField
        label="Cards (AI)"
        name="count"
        type="number"
        min={5}
        max={20}
        value={count}
        onChange={(e) => setCount(Number(e.target.value))}
      />
    </div>
  )
}
