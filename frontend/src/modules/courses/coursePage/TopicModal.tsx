import type { Dispatch, SetStateAction } from 'react'
import { Modal } from '../../../components/Modal'
import type { CourseDetail, Topic } from '../api/coursesApi'
import { TopicForm } from './TopicForm'

/** If the topic window is open. With a topic it changes that one, without one it adds. */
export type TopicFormState = { topic?: Topic; open: boolean }

/** What TopicModal needs. */
type TopicModalProps = {
  topicForm: TopicFormState
  setTopicForm: Dispatch<SetStateAction<TopicFormState>>
  course: CourseDetail
  /** The class of a new topic. 0 means every student. */
  packageId: number
  onChange: () => void
}

/** The window to add or change a topic. */
export function TopicModal({ topicForm, setTopicForm, course, packageId, onChange }: TopicModalProps) {
  return (
    <Modal
      open={topicForm.open}
      title={topicForm.topic ? 'Change topic' : 'Add topic'}
      onClose={() => setTopicForm({ open: false })}
    >
      {topicForm.open ? (
        <TopicForm
          courseId={course.id}
          topic={topicForm.topic}
          startPackageId={packageId}
          onSaved={() => {
            setTopicForm({ open: false })
            onChange()
          }}
        />
      ) : null}
    </Modal>
  )
}
