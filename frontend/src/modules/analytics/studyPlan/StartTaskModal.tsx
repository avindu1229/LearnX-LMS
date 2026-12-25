import { ArrowRight, FileQuestion, Video } from 'lucide-react'
import { Link } from 'react-router'
import { Modal } from '../../../components/Modal'
import type { StudyTask } from '../api/studyPlanApi'
import '../styles/start-task.css'

/** The other way to work on a task: its own page. */
const otherPage: Record<string, string> = {
  REVISE: 'Open the notes',
  FLASHCARDS: 'Open the flashcards',
  PRACTICE: 'Practise with AI questions',
  MOCK_EXAM: 'Start the mock exam with practice questions',
}

/** What StartTaskModal needs. It is open while there is a task. */
type StartTaskModalProps = { task: StudyTask | null; courseId: number; onClose: () => void }

/** Asks how to start: watch the recording first, or go straight to the questions. */
export function StartTaskModal({ task, courseId, onClose }: StartTaskModalProps) {
  const place = `${task?.topicId}?course=${courseId}&task=${task?.id}`
  return (
    <Modal open={!!task} title="How do you want to start?" onClose={onClose}>
      <div className="stack">
        <p className="muted start-task-name">{task?.activity}</p>
        {task?.topicId ? (
          <div className="start-options">
            <Link to={`/student/recordings/${place}`}>
              <Video size={28} />
              <strong>Watch the recording</strong>
              <small>The questions come after it.</small>
            </Link>
            <Link to={`/student/question-bank/${place}`}>
              <FileQuestion size={28} />
              <strong>Answer questions</strong>
              <small>Go straight to the question bank.</small>
            </Link>
          </div>
        ) : null}
        {task?.link ? (
          <Link className="row small" to={task.link}>
            {otherPage[task.activityType] ?? 'Open the page of this task'} <ArrowRight size={14} />
          </Link>
        ) : null}
      </div>
    </Modal>
  )
}
