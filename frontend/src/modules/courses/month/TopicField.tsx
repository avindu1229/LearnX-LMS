import { TextField } from '../../../components/FormFields'
import type { Topic } from '../api/coursesApi'
import { Choices } from '../shared/Choices'

/** What TopicField needs. The topic 0 means: make a new one with the name `newName`. */
type TopicFieldProps = {
  topics: Topic[]
  topicId: number
  setTopicId: (id: number) => void
  newName: string
  setNewName: (name: string) => void
}

/** Choose the topic of a lesson, or type the name of a new topic. */
export function TopicField({ topics, topicId, setTopicId, newName, setNewName }: TopicFieldProps) {
  const options = [...topics.map((t) => ({ value: t.id, label: t.name })), { value: 0, label: '+ New topic' }]
  return (
    <>
      {topics.length > 0 ? (
        <Choices label="Topic" value={topicId} options={options} onChange={setTopicId} />
      ) : null}
      {topicId === 0 ? (
        <TextField
          label={topics.length > 0 ? 'Name of the new topic' : 'Topic'}
          name="topic"
          required
          minLength={2}
          maxLength={150}
          placeholder="For example: Atoms"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
        />
      ) : null}
    </>
  )
}
