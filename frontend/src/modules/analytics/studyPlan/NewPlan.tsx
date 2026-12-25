import { CalendarCheck } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { SelectField } from '../../../components/FormFields'
import { notify } from '../../../lib/notify'
import { errorMessage, useApi } from '../../../lib/useApi'
import { coursesApi } from '../../courses/api/coursesApi'
import { type StudyPlan, studyPlanApi } from '../api/studyPlanApi'
import { shortDate } from '../shared/dates'
import { PlanChoice } from './PlanChoice'

/** What NewPlan needs. `onCancel` is only there when an old plan exists. */
type NewPlanProps = { onCreated: (plan: StudyPlan) => void; onCancel?: () => void }

/** Choose an exam or a course, the number of days and the minutes for each day. */
export function NewPlan({ onCreated, onCancel }: NewPlanProps) {
  const courses = useApi(coursesApi.mine, [])
  const exams = useApi(studyPlanApi.upcomingExams, [])
  const [picked, setPicked] = useState('')
  const [days, setDays] = useState(7)
  const [minutesPerDay, setMinutes] = useState(60)
  const [busy, setBusy] = useState(false)
  const options = [
    ...(exams.data ?? []).map((e) => ({
      value: `exam:${e.id}`,
      label: `Exam: ${e.title}${e.startsAt ? ` (${shortDate(e.startsAt)})` : ''}`,
    })),
    ...(courses.data ?? []).map((c) => ({ value: `course:${c.id}`, label: `Course: ${c.title}` })),
  ]
  const target = picked || options[0]?.value || ''

  /** Asks the server to build the plan. */
  const create = async () => {
    const [kind, id] = target.split(':')
    const goal = kind === 'exam' ? { examId: Number(id) } : { courseId: Number(id) }
    setBusy(true)
    try {
      onCreated(await studyPlanApi.createStudyPlan({ ...goal, days, minutesPerDay }))
      notify.success('Your plan is ready')
    } catch (e) {
      notify.error(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card title="Build a study plan" icon={CalendarCheck}>
      <div className="stack">
        <SelectField
          label="Prepare for"
          hint="A plan for an exam ends before the exam day, so it can be shorter."
          value={target}
          onChange={(e) => setPicked(e.target.value)}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </SelectField>
        <PlanChoice label="How many days?" unit="days" options={[3, 5, 7, 10, 14]} value={days} onChange={setDays} />
        <PlanChoice
          label="How long each day?"
          unit="min"
          options={[15, 30, 45, 60, 90, 120]}
          value={minutesPerDay}
          onChange={setMinutes}
        />
        <div className="row">
          <Button loading={busy} disabled={!target} onClick={create}>
            Build my plan
          </Button>
          {onCancel ? (
            <Button variant="ghost" onClick={onCancel}>
              Keep my old plan
            </Button>
          ) : null}
        </div>
      </div>
    </Card>
  )
}
