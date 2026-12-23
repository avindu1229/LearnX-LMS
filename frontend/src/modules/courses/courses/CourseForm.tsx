import { type FormEvent, type ReactNode, useState } from 'react'
import { Button } from '../../../components/Button'
import { TextArea, TextField } from '../../../components/FormFields'
import { Alert } from '../../../components/Messages'
import { errorMessage, useApi } from '../../../lib/useApi'
import { type CourseDetail, type CourseInput, coursesApi } from '../api/coursesApi'
import { type CourseFields, PeriodAndPrice, SubjectAndCode } from './CourseFormFields'

/** What CourseForm needs. `save` sends the course to the backend. `children` are extra fields at the top. */
type CourseFormProps = {
  course?: CourseDetail
  subjectId?: number
  save: (input: CourseInput) => Promise<unknown>
  children?: ReactNode
}

/** The form for a new course, or to change one. */
export function CourseForm({ course, subjectId, save, children }: CourseFormProps) {
  const subjects = useApi(coursesApi.subjects, [])
  const [form, setForm] = useState<CourseFields>({
    subjectId: course?.subject.id ?? subjectId ?? 0,
    courseCode: course?.courseCode ?? '',
    grade: course?.grade ?? 0,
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
      [k]: ['subjectId', 'grade', 'priceLkr'].includes(k) ? Number(e.target.value) : e.target.value,
    })

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await save({ ...form, grade: form.grade || null })
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="form" onSubmit={submit}>
      {error ? <Alert>{error}</Alert> : null}
      {children}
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
