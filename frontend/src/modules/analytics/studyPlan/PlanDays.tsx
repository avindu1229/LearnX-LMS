import type { StudyTask } from '../api/studyPlanApi'
import { shortDate, todayText, weekday } from '../shared/dates'
import '../styles/plan.css'
import { dayState, stateLabel } from './dayState'

/** What PlanDays needs. */
type PlanDaysProps = {
  days: string[]
  tasks: StudyTask[]
  chosen: string
  choose: (day: string) => void
}

/** One button for each day of the plan. Green is done, red is not done, purple is still to come. */
export function PlanDays({ days, tasks, chosen, choose }: PlanDaysProps) {
  return (
    <div className="plan-days" role="group" aria-label="Days of the plan">
      {days.map((day) => {
        const ofDay = tasks.filter((task) => task.date === day)
        const done = ofDay.filter((task) => task.status === 'DONE').length
        const state = dayState(day, ofDay)
        return (
          <button
            key={day}
            type="button"
            className={`plan-day ${state} ${day === chosen ? 'on' : ''}`}
            aria-pressed={day === chosen}
            onClick={() => choose(day)}
          >
            <small>{day === todayText() ? 'Today' : weekday(day)}</small>
            <strong>{shortDate(day)}</strong>
            <span className="plan-state">{stateLabel[state]}</span>
            <small>
              {done} of {ofDay.length} tasks
            </small>
          </button>
        )
      })}
    </div>
  )
}
