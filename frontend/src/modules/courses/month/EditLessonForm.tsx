import { type FormEvent, useState } from 'react'
import { Button } from '../../../components/Button'
import { SelectField, TextArea, TextField } from '../../../components/FormFields'
import { Alert } from '../../../components/Messages'
import { notify } from '../../../lib/notify'
import { errorMessage } from '../../../lib/useApi'
import type { Topic } from '../api/coursesApi'
import { type Material, materialsApi } from '../api/materialsApi'
import { LessonPlaceFields } from './LessonPlaceFields'

/** Change the title, date, type, topic, language or status of a lesson. */
export function EditLessonForm({
  m,
  topics,
  onSaved,
}: {
  m: Material
  topics: Topic[]
  onSaved: () => void
}) {
  const [form, setForm] = useState({
    title: m.title,
    lessonDate: m.lessonDate,
    isPaper: m.lessonType === 'PAPER',
    description: m.description ?? '',
    topicId: m.topicId,
    language: m.language,
    status: m.status,
  })
  const [error, setError] = useState<string | null>(null)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    try {
      await materialsApi.updateMaterial(m.id, form)
      notify.success('Lesson saved.')
      onSaved()
    } catch (err) {
      setError(errorMessage(err))
    }
  }
  return (
    <form className="form" onSubmit={submit}>
      {error ? <Alert>{error}</Alert> : null}
      <TextField
        label="Title"
        name="title"
        required
        value={form.title}
        onChange={(e) => setForm({ ...form, title: e.target.value })}
      />
      <div className="form-row">
        <TextField
          label="Date of the lesson"
          name="lessonDate"
          type="date"
          required
          value={form.lessonDate}
          onChange={(e) => setForm({ ...form, lessonDate: e.target.value })}
        />
        {m.kind === 'VIDEO' ? null : (
          <SelectField
            label="Type"
            value={form.isPaper ? 'PAPER' : 'TUTE'}
            onChange={(e) => setForm({ ...form, isPaper: e.target.value === 'PAPER' })}
          >
            <option value="TUTE">Tute</option>
            <option value="PAPER">Paper</option>
          </SelectField>
        )}
      </div>
      <TextArea
        label="Description"
        name="description"
        rows={2}
        value={form.description}
        onChange={(e) => setForm({ ...form, description: e.target.value })}
      />
      <LessonPlaceFields form={form} change={(part) => setForm({ ...form, ...part })} topics={topics} />
      <div className="form-actions">
        <Button type="submit">Save</Button>
      </div>
    </form>
  )
}
