import { SelectField, TextField } from '../../../components/FormFields'
import type { ApiState } from '../../../lib/useApi'
import type { Subject } from '../api/coursesApi'
import { GradeField } from './GradeField'

/** Everything the person can type in the course form. */
export type CourseFields = {
  subjectId: number
  courseCode: string
  /** 0 means every grade. */
  grade: number
  title: string
  description: string
  semester: string
  academicYear: string
  priceLkr: number
}

/** The subject, the grade and the course code. */
export function SubjectAndCode({
  form,
  change,
  subjects,
}: {
  form: CourseFields
  change: (k: keyof CourseFields) => (e: { target: { value: string } }) => void
  subjects: ApiState<Subject[]>
}) {
  return (
    <div className="form-row">
      <SelectField
        label="Subject"
        name="subjectId"
        value={form.subjectId || ''}
        onChange={change('subjectId')}
        required
      >
        <option value="">Choose a subject…</option>
        {(subjects.data ?? []).map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </SelectField>
      <GradeField value={form.grade} onChange={change('grade')} />
      <TextField
        label="Course code"
        name="courseCode"
        required
        maxLength={20}
        placeholder="SCI-102"
        value={form.courseCode}
        onChange={change('courseCode')}
      />
    </div>
  )
}

/** Semester, year and price. */
export function PeriodAndPrice({
  form,
  change,
}: {
  form: CourseFields
  change: (k: keyof CourseFields) => (e: { target: { value: string } }) => void
}) {
  return (
    <div className="form-row">
      <TextField
        label="Term / semester"
        name="semester"
        maxLength={20}
        placeholder="Term 1"
        value={form.semester}
        onChange={change('semester')}
      />
      <TextField
        label="Academic year"
        name="academicYear"
        placeholder="2026/2027"
        pattern="\d{4}/\d{4}"
        value={form.academicYear}
        onChange={change('academicYear')}
      />
      <TextField
        label="Monthly fee (LKR)"
        name="priceLkr"
        type="number"
        min={0}
        step={50}
        value={form.priceLkr}
        onChange={change('priceLkr')}
      />
    </div>
  )
}
