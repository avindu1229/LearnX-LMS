import { CheckCircle2, Circle } from 'lucide-react'
import { Link } from 'react-router'
import { Badge } from '../../../components/Badge'
import { formatDate } from '../../../lib/format'
import type { StudyPlan, StudyTask } from '../api/studyPlanApi'

/** What PlanDay needs. */
type PlanDayProps = {
  day: string
  today: string
  plan: StudyPlan
  toggle: (id: number, status: 'TODO' | 'DONE') => Promise<void>
}

/** All tasks of one day. */
export function PlanDay({ day, today, plan, toggle }: PlanDayProps) {
  return (
    <div>
      <strong className="small">{day === today ? 'Today' : formatDate(day)}</strong>
      <div className="stack-sm">
        {plan.items
          .filter((i) => i.date === day)
          .map((i) => (
            <PlanTask key={i.id} task={i} toggle={toggle} />
          ))}
      </div>
    </div>
  )
}

/** One task. Click the circle when it is done. */
function PlanTask({
  task,
  toggle,
}: {
  task: StudyTask
  toggle: (id: number, status: 'TODO' | 'DONE') => Promise<void>
}) {
  return (
    <div className="material">
      <button
        type="button"
        className="link-btn row"
        aria-label={task.status === 'DONE' ? 'Mark as not done' : 'Mark as done'}
        onClick={() => toggle(task.id, task.status === 'DONE' ? 'TODO' : 'DONE')}
      >
        {task.status === 'DONE' ? <CheckCircle2 size={18} color="var(--green)" /> : <Circle size={18} />}
        <span
          style={{
            textDecoration: task.status === 'DONE' ? 'line-through' : undefined,
            textAlign: 'left',
          }}
        >
          {task.activity}
        </span>
      </button>
      <span className="row small">
        {task.durationMinutes} min{' '}
        <Badge
          value={task.priority === 'HIGH' ? 'REJECTED' : task.priority === 'MEDIUM' ? 'PENDING' : 'ARCHIVED'}
          label={task.priority.toLowerCase()}
        />
        {task.link ? <Link to={task.link}>Open</Link> : null}
      </span>
    </div>
  )
}
