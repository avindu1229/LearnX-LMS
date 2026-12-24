import { type FormEvent, useState } from 'react'
import { Button } from '../../../components/Button'
import { TextArea, TextField } from '../../../components/FormFields'
import { Alert } from '../../../components/Messages'
import { errorMessage } from '../../../lib/useApi'
import { coursesApi, type Topic } from '../api/coursesApi'
import { TopicMonthFields } from './TopicMonthFields'

/** What TopicForm needs. Without a topic it adds a new one, in this class and month. */
type TopicFormProps = {
  courseId: number
  topic?: Topic
  startPackageId: number
  startPeriod: string
  onSaved: () => void
}

/** Add a topic, or change its name and its month. */
export function TopicForm({ courseId, topic, startPackageId, startPeriod, onSaved }: TopicFormProps) {
  const [name, setName] = useState(topic?.name ?? '')
  const [description, setDescription] = useState(topic?.description ?? '')
  const [packageId, setPackageId] = useState(topic ? (topic.packageId ?? 0) : startPackageId)
  const [period, setPeriod] = useState(topic ? (topic.period ?? '') : startPeriod)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    // Without a class the topic has no month, so every student of the course can open it.
    const input = {
      name,
      description,
      packageId: packageId || null,
      period: packageId ? period : null,
    }
    try {
      if (topic) await coursesApi.updateTopic(topic.id, input)
      else await coursesApi.createTopic(courseId, input)
      onSaved()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }
  return (
    <form className="form" onSubmit={submit}>
      {error ? <Alert>{error}</Alert> : null}
      <TextField
        label="Topic name"
        name="name"
        required
        minLength={2}
        maxLength={150}
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <TextArea
        label="Description"
        name="description"
        maxLength={500}
        rows={2}
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />
      <TopicMonthFields
        courseId={courseId}
        packageId={packageId}
        setPackageId={setPackageId}
        period={period}
        setPeriod={setPeriod}
      />
      <div className="form-actions">
        <Button type="submit" loading={busy}>
          Save topic
        </Button>
      </div>
    </form>
  )
}
