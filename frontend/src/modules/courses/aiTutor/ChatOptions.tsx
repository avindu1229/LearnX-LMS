import type { Dispatch, SetStateAction } from 'react'
import { SelectField } from '../../../components/FormFields'
import type { ApiState } from '../../../lib/useApi'
import type { CourseSummary } from '../api/coursesApi'
import { type Lang, LANGS } from '../api/sharedTypes'

/** What ChatOptions needs. */
type ChatOptionsProps = {
  mode: 'TUTOR' | 'COURSE'
  effectiveCourse: number
  setCourseId: Dispatch<SetStateAction<number>>
  setActive: Dispatch<SetStateAction<number | null>>
  courses: ApiState<CourseSummary[]>
  language: Lang
  setLanguage: Dispatch<SetStateAction<Lang>>
}

/** Choose the course and the answer language. */
export function ChatOptions({
  mode,
  effectiveCourse,
  setCourseId,
  setActive,
  courses,
  language,
  setLanguage,
}: ChatOptionsProps) {
  return (
    <div className="row" style={{ marginBottom: '1rem' }}>
      <SelectField
        label={mode === 'TUTOR' ? 'Course (optional)' : 'Course'}
        value={effectiveCourse}
        onChange={(e) => {
          setCourseId(Number(e.target.value))
          setActive(null)
        }}
      >
        {mode === 'TUTOR' ? <option value={0}>Any subject</option> : null}
        {(courses.data ?? []).map((c) => (
          <option key={c.id} value={c.id}>
            {c.title}
          </option>
        ))}
      </SelectField>
      <SelectField
        label="Answer language"
        value={language}
        onChange={(e) => setLanguage(e.target.value as Lang)}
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
