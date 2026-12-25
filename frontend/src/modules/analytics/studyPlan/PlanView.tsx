import { ListChecks } from 'lucide-react'
import { useState } from 'react'
import { Card } from '../../../components/Card'
import { formatDate } from '../../../lib/format'
import { celebrate, notify } from '../../../lib/notify'
import { errorMessage } from '../../../lib/useApi'
import { type StudyPlan, studyPlanApi } from '../api/studyPlanApi'
import { todayText } from '../shared/dates'
import { NextStepCard } from '../shared/NextStepCard'
import { PlanDay } from './PlanDay'
import { PlanDays } from './PlanDays'
import { PlanHero } from './PlanHero'

/** What PlanView needs. */
type PlanViewProps = { plan: StudyPlan; onChange: (plan: StudyPlan) => void; onNew: () => void }

/** My study plan: choose a day and tick its tasks. It opens on today. */
export function PlanView({ plan, onChange, onNew }: PlanViewProps) {
  const today = todayText()
  const days = [...new Set(plan.items.map((task) => task.date))]
  const [picked, setPicked] = useState('')
  const day = [picked, today].find((d) => days.includes(d)) ?? days[0]
  const tasks = plan.items.filter((task) => task.date === day)
  const minutes = tasks.reduce((sum, task) => sum + task.durationMinutes, 0)

  /** Saves the tick. The last tick of the plan gets a small party. */
  const toggle = async (id: number, status: 'TODO' | 'DONE') => {
    try {
      const saved = await studyPlanApi.setPlanItem(id, status)
      onChange(saved)
      if (saved.status === 'COMPLETED') {
        celebrate()
        notify.success('Plan completed!')
      }
    } catch (e) {
      notify.error(errorMessage(e))
    }
  }

  return (
    <>
      <PlanHero plan={plan} days={days} onNew={onNew} />
      <PlanDays days={days} tasks={plan.items} chosen={day} choose={setPicked} />
      <div className="m4-split">
        <Card
          title={day === today ? "Today's tasks" : `Tasks for ${formatDate(day)}`}
          icon={ListChecks}
          actions={<span className="small muted">{minutes} min</span>}
        >
          <PlanDay tasks={tasks} courseId={plan.courseId ?? 0} toggle={toggle} />
        </Card>
        <NextStepCard />
      </div>
    </>
  )
}
