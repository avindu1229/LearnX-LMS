import { type FormEvent, useState } from 'react'
import { Button } from '../../../components/Button'
import { SelectField, TextArea, TextField } from '../../../components/FormFields'
import { Alert } from '../../../components/Messages'
import { errorMessage, useApi } from '../../../lib/useApi'
import { courseAdminApi } from '../api/courseAdminApi'
import { type CourseDetail, type CourseInput, coursesApi } from '../api/coursesApi'
import { type CourseFields, PeriodAndPrice, SubjectAndCode } from './CourseFormFields'

/** The form for a new course, or to change one. Admins can also choose the lecturer. */
export function CourseForm({
  course,
  admin,
  onSaved,
}: {
  course?: CourseDetail
  admin?: boolean
  onSaved: (c: CourseDetail) => void
}) {
  const subjects = useApi(coursesApi.subjects, [])
  const lecturers = useApi(() => (admin ? courseAdminApi.lecturerOptions() : Promise.resolve([])), [admin])
  const [form, setForm] = useState<CourseFields>({
    subjectId: course?.subject.id ?? 0,
    courseCode: course?.courseCode ?? '',
    title: course?.title ?? '',
    description: course?.description ?? '',
    semester: course?.semester ?? '',
    academicYear: course?.academicYear ?? '',
    priceLkr: course?.priceLkr ?? 0,
    lecturerId: course?.lecturer.id ?? 0,
  })
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const set = (k: keyof CourseFields) => (e: { target: { value: string } }) =>
    setForm({
      ...form,
      [k]: ['subjectId', 'priceLkr', 'lecturerId'].includes(k) ? Number(e.target.value) : e.target.value,
    })

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const body: CourseInput = { ...form, lecturerId: admin && form.lecturerId ? form.lecturerId : undefined }
    try {
      onSaved(course ? await coursesApi.update(course.id, body) : await coursesApi.create(body))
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
      {admin ? (
        <SelectField label="Lecturer" value={form.lecturerId} onChange={set('lecturerId')} required>
          <option value={0}>Choose a lecturer…</option>
          {(lecturers.data ?? []).map((l) => (
            <option key={l.id} value={l.id}>
              {l.fullName}
            </option>
          ))}
        </SelectField>
      ) : null}
      <div className="form-actions">
        <Button type="submit" loading={busy}>
          {course ? 'Save course' : 'Create course'}
        </Button>
      </div>
    </form>
  )
}
