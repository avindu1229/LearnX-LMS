import type { Dispatch, SetStateAction } from 'react'
import { SelectField, TextField } from '../../../components/FormFields'
import type { ApiState } from '../../../lib/useApi'
import type { CourseSummary, Topic } from '../api/coursesApi'
import { type Difficulty, type Lang, LANGS } from '../api/sharedTypes'
import { type PracticeOptions, TYPES } from './practiceOptions'

/** What PracticeOptionsRow needs. */
type PracticeOptionsRowProps = {
  courseId: number
  setCourseId: Dispatch<SetStateAction<number>>
  setTopicId: Dispatch<SetStateAction<number>>
  courses: ApiState<CourseSummary[]>
  topicId: number
  topics: ApiState<Topic[]>
  options: PracticeOptions
  setOptions: Dispatch<SetStateAction<PracticeOptions>>
}

/** Course, topic, type, level, number and language. */
export function PracticeOptionsRow({
  courseId,
  setCourseId,
  setTopicId,
  courses,
  topicId,
  topics,
  options,
  setOptions,
}: PracticeOptionsRowProps) {
  return (
    <div className="form-row">
      <SelectField
        label="Course"
        value={courseId}
        onChange={(e) => {
          setCourseId(Number(e.target.value))
          setTopicId(0)
        }}
      >
        {(courses.data ?? []).map((c) => (
          <option key={c.id} value={c.id}>
            {c.title}
          </option>
        ))}
      </SelectField>
      <SelectField label="Topic" value={topicId} onChange={(e) => setTopicId(Number(e.target.value))}>
        {(topics.data ?? []).map((t) => (
          <option key={t.id} value={t.id}>
            {t.name}
          </option>
        ))}
      </SelectField>
      <SelectField
        label="Question type"
        value={options.questionType}
        onChange={(e) => setOptions({ ...options, questionType: e.target.value })}
      >
        {TYPES.map((t) => (
          <option key={t.v} value={t.v}>
            {t.l}
          </option>
        ))}
      </SelectField>
      <SelectField
        label="Difficulty"
        value={options.difficulty}
        onChange={(e) => setOptions({ ...options, difficulty: e.target.value as Difficulty })}
      >
        <option value="EASY">Easy</option>
        <option value="MEDIUM">Medium</option>
        <option value="HARD">Hard</option>
      </SelectField>
      <TextField
        label="Questions"
        name="count"
        type="number"
        min={1}
        max={10}
        value={options.count}
        onChange={(e) => setOptions({ ...options, count: Number(e.target.value) })}
      />
      <SelectField
        label="Language"
        value={options.language}
        onChange={(e) => setOptions({ ...options, language: e.target.value as Lang })}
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
