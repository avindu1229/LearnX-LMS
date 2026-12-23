import { type FormEvent, useState } from 'react'
import { Button } from '../../../components/Button'
import { SelectField, TextArea, TextField } from '../../../components/FormFields'
import { Alert } from '../../../components/Messages'
import { notify } from '../../../lib/notify'
import { errorMessage } from '../../../lib/useApi'
import type { Topic } from '../api/coursesApi'
import { type Material, materialsApi } from '../api/materialsApi'
import { type Lang, LANGS } from '../api/sharedTypes'

/** Change the title, topic, language or status of a material. */
export function EditMaterialForm({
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
      notify.success('Material saved.')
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
      <TextArea
        label="Description"
        name="description"
        rows={2}
        value={form.description}
        onChange={(e) => setForm({ ...form, description: e.target.value })}
      />
      <div className="form-row">
        <SelectField
          label="Topic"
          value={form.topicId}
          onChange={(e) => setForm({ ...form, topicId: Number(e.target.value) })}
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
          onChange={(e) => setForm({ ...form, language: e.target.value as Lang })}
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
          onChange={(e) => setForm({ ...form, status: e.target.value as Material['status'] })}
        >
          <option value="DRAFT">Draft</option>
          <option value="PUBLISHED">Published</option>
        </SelectField>
      </div>
      <div className="form-actions">
        <Button type="submit">Save</Button>
      </div>
    </form>
  )
}
