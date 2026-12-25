import { ArrowRight, CheckCircle2, Circle } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../../components/Button'
import type { StudyTask } from '../api/studyPlanApi'
import { PriorityBadge } from '../shared/TopicBadges'
import '../styles/plan.css'
import { taskState } from './dayState'
import { StartTaskModal } from './StartTaskModal'

/** Saves a task as done or not done. */
type Toggle = (id: number, status: 'TODO' | 'DONE') => Promise<void>

/** What PlanDay needs. */
type PlanDayProps = { tasks: StudyTask[]; courseId: number; toggle: Toggle }

/** All tasks of one day. "Start" asks what to do first: the recording or the questions. */
export function PlanDay({ tasks, courseId, toggle }: PlanDayProps) {
  const [started, setStarted] = useState<StudyTask | null>(null)
  return (
    <div className="plan-tasks">
      {tasks.map((task) => (
        <PlanTask key={task.id} task={task} toggle={toggle} onStart={() => setStarted(task)} />
      ))}
      <StartTaskModal task={started} courseId={courseId} onClose={() => setStarted(null)} />
    </div>
  )
}

/** One task: green when done, red when not done, purple when its day is still to come. */
function PlanTask({ task, toggle, onStart }: { task: StudyTask; toggle: Toggle; onStart: () => void }) {
  const done = task.status === 'DONE'
  return (
    <div className={`plan-task ${taskState(task)}`}>
      <button
        type="button"
        className="plan-task-check"
        aria-label={`${task.activity}: mark as ${done ? 'not done' : 'done'}`}
        onClick={() => toggle(task.id, done ? 'TODO' : 'DONE')}
      >
        {done ? <CheckCircle2 size={22} /> : <Circle size={22} />}
      </button>
      <span className="plan-task-text">
        <strong>{task.activity}</strong>
        <small>
          {task.durationMinutes} min{task.topicName ? ` on ${task.topicName}` : ''}
        </small>
      </span>
      {done ? (
        <span className="plan-state">Done</span>
      ) : (
        <>
          <PriorityBadge priority={task.priority} />
          <Button className="btn-sm" variant="secondary" onClick={onStart}>
            Start <ArrowRight size={14} />
          </Button>
        </>
      )}
    </div>
  )
}
