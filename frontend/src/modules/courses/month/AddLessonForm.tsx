import { Button } from '../../../components/Button'
import { TextField } from '../../../components/FormFields'
import { Alert } from '../../../components/Messages'
import type { LessonType } from '../api/materialsApi'
import type { LessonsData } from '../api/monthsApi'
import { Choices } from '../shared/Choices'
import { lessonLook } from './lessonLook'
import { LanguageAndPublish, type MaterialKind, MaterialContentFields } from './MaterialContentFields'
import { TopicField } from './TopicField'
import { useAddLesson } from './useAddLesson'

/** What AddLessonForm needs. `first` fills in the title and the date, for example after a live class. */
type AddLessonFormProps = {
  data: LessonsData
  type: LessonType
  first: { title?: string; date?: string }
  onSaved: () => void
}

/** How a tute or a paper can be given. A recording is always a link. */
const ways: { value: MaterialKind; label: string }[] = [
  { value: 'FILE', label: 'Upload a file' },
  { value: 'NOTE', label: 'Write it here' },
  { value: 'LINK', label: 'Add a link' },
]

/** Add a tute, a paper or a recording to this month. */
export function AddLessonForm({ data, type, first, onSaved }: AddLessonFormProps) {
  const { form, change, setFile, busy, error, submit } = useAddLesson(data, type, first, onSaved)
  const name = lessonLook[type].name.toLowerCase()
  return (
    <form className="form" onSubmit={submit}>
      {error ? <Alert>{error}</Alert> : null}
      <div className="form-row">
        <TextField
          label="Title"
          name="title"
          required
          minLength={2}
          maxLength={150}
          value={form.title}
          onChange={(e) => change({ title: e.target.value })}
        />
        <TextField
          label="Date of the lesson"
          name="lessonDate"
          type="date"
          required
          value={form.date}
          onChange={(e) => change({ date: e.target.value })}
        />
      </div>
      <TopicField
        topics={data.topics}
        topicId={form.topicId}
        setTopicId={(topicId) => change({ topicId })}
        newName={form.newTopic}
        setNewName={(newTopic) => change({ newTopic })}
      />
      {type === 'RECORDING' ? null : (
        <Choices label="How?" value={form.kind} options={ways} onChange={(kind) => change({ kind })} />
      )}
      <MaterialContentFields
        kind={form.kind}
        setFile={setFile}
        text={form.text}
        setText={(text) => change({ text })}
        url={form.url}
        setUrl={(url) => change({ url })}
      />
      <LanguageAndPublish
        language={form.language}
        setLanguage={(language) => change({ language })}
        publish={form.publish}
        setPublish={(publish) => change({ publish })}
      />
      <div className="form-actions">
        <Button type="submit" loading={busy}>
          Add {name}
        </Button>
      </div>
    </form>
  )
}
