import { type FormEvent, useState } from 'react'
import { Button } from '../../../components/Button'
import { TextArea, TextField } from '../../../components/FormFields'
import { Alert } from '../../../components/Messages'
import { errorMessage } from '../../../lib/useApi'
import type { CourseDetail, CourseInput } from '../api/coursesApi'
import { GradeField } from '../shared/GradeField'

/** What CourseDetailsForm needs. `save` sends the changes to the backend. */
type CourseDetailsFormProps = { course: CourseDetail; save: (input: CourseInput) => Promise<unknown> }

/** The details that students see about a lecturer's course. */
export function CourseDetailsForm({ course, save }: CourseDetailsFormProps) {
  const [form, setForm] = useState({
    title: course.title,
    courseCode: course.courseCode,
    grade: course.grade ?? 0,
    description: course.description ?? '',
    semester: course.semester ?? '',
    academicYear: course.academicYear ?? '',
  })
  const [error, setError] = useState<string | null>(null)
  /** Everything a text box needs for one value of the form. */
  const field = (name: 'title' | 'courseCode' | 'description' | 'semester' | 'academicYear') => ({
    name,
    value: form[name],
    onChange: (e: { target: { value: string } }) => setForm({ ...form, [name]: e.target.value }),
  })
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    try {
      await save({ ...form, grade: form.grade || null })
    } catch (err) {
      setError(errorMessage(err))
    }
  }
  return (
    <form className="form" onSubmit={submit}>
      {error ? <Alert>{error}</Alert> : null}
      <TextField label="Title" required minLength={3} maxLength={150} {...field('title')} />
      <div className="form-row">
        <GradeField
          value={form.grade}
          onChange={(e) => setForm({ ...form, grade: Number(e.target.value) })}
        />
        <TextField label="Course code" required maxLength={20} {...field('courseCode')} />
      </div>
      <TextArea label="Description" maxLength={4000} rows={3} {...field('description')} />
      <div className="form-row">
        <TextField label="Term / semester" maxLength={20} placeholder="Term 1" {...field('semester')} />
        <TextField
          label="Academic year"
          placeholder="2026/2027"
          pattern="\d{4}/\d{4}"
          {...field('academicYear')}
        />
      </div>
      <div className="form-actions">
        <Button type="submit">Save</Button>
      </div>
    </form>
  )
}
