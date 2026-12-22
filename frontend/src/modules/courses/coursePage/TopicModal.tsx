import { type Dispatch, type FormEvent, type SetStateAction, useState } from 'react'
import { Button } from '../../../components/Button'
import { TextArea, TextField } from '../../../components/FormFields'
import { Alert } from '../../../components/Messages'
import { Modal } from '../../../components/Modal'
import { errorMessage } from '../../../lib/useApi'
import { type CourseDetail, coursesApi, type Topic } from '../api/coursesApi'

/** If the topic window is open. With a topic it renames, without one it adds. */
export type TopicFormState = { topic?: Topic; open: boolean }

/** What TopicModal needs. */
type TopicModalProps = {
  topicForm: TopicFormState
  setTopicForm: Dispatch<SetStateAction<TopicFormState>>
  course: CourseDetail
  onChange: () => void
}

/** The window to add or rename a topic. */
export function TopicModal({ topicForm, setTopicForm, course, onChange }: TopicModalProps) {
  return (
    <Modal
      open={topicForm.open}
      title={topicForm.topic ? 'Rename topic' : 'Add topic'}
      onClose={() => setTopicForm({ open: false })}
    >
      {topicForm.open ? (
        <TopicForm
          courseId={course.id}
          topic={topicForm.topic}
          onSaved={() => {
            setTopicForm({ open: false })
            onChange()
          }}
        />
      ) : null}
    </Modal>
  )
}

/** Add a topic, or change its name. */
function TopicForm({ courseId, topic, onSaved }: { courseId: number; topic?: Topic; onSaved: () => void }) {
  const [name, setName] = useState(topic?.name ?? '')
  const [description, setDescription] = useState(topic?.description ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      if (topic) await coursesApi.updateTopic(topic.id, { name, description })
      else await coursesApi.createTopic(courseId, { name, description })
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
      <div className="form-actions">
        <Button type="submit" loading={busy}>
          Save topic
        </Button>
      </div>
    </form>
  )
}
