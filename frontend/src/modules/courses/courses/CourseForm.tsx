import { type FormEvent, useState } from 'react'
import { Button } from '../../../components/Button'
import { TextArea, TextField } from '../../../components/FormFields'
import { Alert } from '../../../components/Messages'
import { errorMessage, useApi } from '../../../lib/useApi'
import { type CourseDetail, coursesApi } from '../api/coursesApi'
import { type CourseFields, PeriodAndPrice, SubjectAndCode } from './CourseFormFields'

/** The form for a new course, or to change one. Only lecturers use it. */
export function CourseForm({
  course,
  onSaved,
}: {
  course?: CourseDetail
  onSaved: (c: CourseDetail) => void
}) {
  const subjects = useApi(coursesApi.subjects, [])
  const [form, setForm] = useState<CourseFields>({
    subjectId: course?.subject.id ?? 0,
    courseCode: course?.courseCode ?? '',
    title: course?.title ?? '',
    description: course?.description ?? '',
    semester: course?.semester ?? '',
    academicYear: course?.academicYear ?? '',
    priceLkr: course?.priceLkr ?? 0,
  })
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const set = (k: keyof CourseFields) => (e: { target: { value: string } }) =>
    setForm({
      ...form,
      [k]: ['subjectId', 'priceLkr'].includes(k) ? Number(e.target.value) : e.target.value,
    })

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      onSaved(course ? await coursesApi.update(course.id, form) : await coursesApi.create(form))
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="form" onSubmit={submit}>
      {error ? <Alert>{error}</Alert> : null}
      <SubjectAndCode form={form} change={set} subjects={subjects} />
      <TextField
        label="Title"
        name="title"
        required
        minLength={3}
        maxLength={150}
        value={form.title}
        onChange={set('title')}
      />
      <TextArea
        label="Description"
        name="description"
        maxLength={4000}
        rows={3}
        value={form.description}
        onChange={set('description')}
      />
      <PeriodAndPrice form={form} change={set} />
      <div className="form-actions">
        <Button type="submit" loading={busy}>
          {course ? 'Save course' : 'Create course'}
        </Button>
      </div>
    </form>
  )
}
