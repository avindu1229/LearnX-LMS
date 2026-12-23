import { CalendarCheck } from 'lucide-react'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { celebrate, notify } from '../../../lib/notify'
import { errorMessage } from '../../../lib/useApi'
import { type StudyPlan, studyPlanApi } from '../api/studyPlanApi'
import { PlanDay } from './PlanDay'

/** My study plan, day by day. */
export function PlanView({
  plan,
  onChange,
  onNew,
}: {
  plan: StudyPlan
  onChange: (p: StudyPlan) => void
  onNew: () => void
}) {
  const done = plan.items.filter((i) => i.status === 'DONE').length
  const toggle = async (id: number, status: 'TODO' | 'DONE') => {
    try {
      const p = await studyPlanApi.setPlanItem(id, status)
      onChange(p)
      if (p.status === 'COMPLETED') {
        celebrate()
        notify.success('Plan completed!')
      }
    } catch (e) {
      notify.error(errorMessage(e))
    }
  }
  const days = [...new Set(plan.items.map((i) => i.date))]
  const today = new Date().toISOString().slice(0, 10)
  return (
    <Card
      title={plan.courseTitle ? `Your plan · ${plan.courseTitle}` : 'Your plan'}
      icon={CalendarCheck}
      actions={
        <Button className="btn-sm" variant="secondary" onClick={onNew}>
          New plan
        </Button>
      }
    >
      <p>{plan.summary}</p>
      <div className="bar-row">
        <span className="small">
          {done} of {plan.items.length} done
        </span>
        <div className="bar">
          <span
            style={{ width: `${(100 * done) / Math.max(1, plan.items.length)}%`, background: 'var(--green)' }}
          />
        </div>
        <span className="small">{Math.round((100 * done) / Math.max(1, plan.items.length))}%</span>
      </div>
      <div className="stack mt">
        {days.map((d) => (
          <PlanDay key={d} day={d} today={today} plan={plan} toggle={toggle} />
        ))}
      </div>
    </Card>
  )
}
