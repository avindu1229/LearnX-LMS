import { SelectField } from '../../../components/FormFields'
import type { Topic } from '../api/coursesApi'
import type { Material } from '../api/materialsApi'
import { type Lang, LANGS } from '../api/sharedTypes'

/** The fields of this row. */
type Place = { topicId: number; language: Lang; status: Material['status'] }

/** What LessonPlaceFields needs. */
type LessonPlaceFieldsProps = { form: Place; change: (part: Partial<Place>) => void; topics: Topic[] }

/** The topic, the language, and if students can see the lesson. */
export function LessonPlaceFields({ form, change, topics }: LessonPlaceFieldsProps) {
  return (
    <div className="form-row">
      <SelectField
        label="Topic"
        value={form.topicId}
        onChange={(e) => change({ topicId: Number(e.target.value) })}
      >
        {topics.map((t) => (
          <option key={t.id} value={t.id}>
            {t.name}
          </option>
        ))}
      </SelectField>
      <SelectField
        label="Language"
        value={form.language}
        onChange={(e) => change({ language: e.target.value as Lang })}
      >
        {LANGS.map((l) => (
          <option key={l.value} value={l.value}>
            {l.label}
          </option>
        ))}
      </SelectField>
      <SelectField
        label="Status"
        value={form.status}
        onChange={(e) => change({ status: e.target.value as Material['status'] })}
      >
        <option value="DRAFT">Draft</option>
        <option value="PUBLISHED">Published</option>
      </SelectField>
    </div>
  )
}
