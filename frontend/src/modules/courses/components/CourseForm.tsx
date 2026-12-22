import { useState, type FormEvent } from 'react'
import { Alert, Button, SelectField, TextArea, TextField } from '../../../components/ui'
import { errorMessage, useApi } from '../../../lib/useApi'
import { coursesApi, type CourseDetail, type CourseInput } from '../api'

/** Create or edit a course. Admins also choose the lecturer. */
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
  const lecturers = useApi(() => (admin ? coursesApi.lecturerOptions() : Promise.resolve([])), [admin])
  const [form, setForm] = useState({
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
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) =>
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
      <div className="form-row">
        <SelectField label="Subject" value={form.subjectId} onChange={set('subjectId')} required>
          <option value={0}>Choose a subject…</option>
          {(subjects.data ?? []).map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </SelectField>
        <TextField
          label="Course code"
          name="courseCode"
          required
          maxLength={20}
          placeholder="SCI-102"
          value={form.courseCode}
          onChange={set('courseCode')}
        />
      </div>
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
      <div className="form-row">
        <TextField
          label="Term / semester"
          name="semester"
          maxLength={20}
          placeholder="Term 1"
          value={form.semester}
          onChange={set('semester')}
        />
        <TextField
          label="Academic year"
          name="academicYear"
          placeholder="2026/2027"
          pattern="\d{4}/\d{4}"
          value={form.academicYear}
          onChange={set('academicYear')}
        />
        <TextField
          label="Monthly fee (LKR)"
          name="priceLkr"
          type="number"
          min={0}
          step={50}
          value={form.priceLkr}
          onChange={set('priceLkr')}
        />
      </div>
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
