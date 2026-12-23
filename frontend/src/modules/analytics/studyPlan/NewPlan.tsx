import { CalendarCheck } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { SelectField, TextField } from '../../../components/FormFields'
import { formatDate } from '../../../lib/format'
import { notify } from '../../../lib/notify'
import { errorMessage, useApi } from '../../../lib/useApi'
import { coursesApi } from '../../courses/api/coursesApi'
import { type StudyPlan, studyPlanApi } from '../api/studyPlanApi'

/** Choose a course, the number of days and the minutes for each day. */
export function NewPlan({ onCreated }: { onCreated: (p: StudyPlan) => void }) {
  const courses = useApi(coursesApi.mine, [])
  const exams = useApi(studyPlanApi.upcomingExams, [])
  const [v, setV] = useState({ target: '', days: 7, minutesPerDay: 60 })
  const [busy, setBusy] = useState(false)
  const target =
    v.target ||
    (exams.data?.[0] ? `exam:${exams.data[0].id}` : courses.data?.[0] ? `course:${courses.data[0].id}` : '')
  const create = async () => {
    const [kind, id] = target.split(':')
    setBusy(true)
    try {
      onCreated(
        await studyPlanApi.createStudyPlan({
          [kind === 'exam' ? 'examId' : 'courseId']: Number(id),
          days: v.days,
          minutesPerDay: v.minutesPerDay,
        }),
      )
      notify.success('Your plan is ready')
    } catch (e) {
      notify.error(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Card title="Build a study plan" icon={CalendarCheck}>
      <div className="form-row">
        <SelectField
          label="Prepare for"
          value={target}
          onChange={(e) => setV({ ...v, target: e.target.value })}
        >
          {(exams.data ?? []).map((e) => (
            <option key={`e${e.id}`} value={`exam:${e.id}`}>
              Exam: {e.title} ({e.startsAt ? formatDate(e.startsAt) : ''})
            </option>
          ))}
          {(courses.data ?? []).map((c) => (
            <option key={`c${c.id}`} value={`course:${c.id}`}>
              Course: {c.title}
            </option>
          ))}
        </SelectField>
        <TextField
          label="Days (3-14)"
          type="number"
          min={3}
          max={14}
          value={v.days}
          onChange={(e) => setV({ ...v, days: Number(e.target.value) })}
        />
        <TextField
          label="Minutes a day"
          type="number"
          min={15}
          max={240}
          step={5}
          value={v.minutesPerDay}
          onChange={(e) => setV({ ...v, minutesPerDay: Number(e.target.value) })}
        />
      </div>
      <div className="form-actions">
        <Button loading={busy} disabled={!target} onClick={create}>
          <CalendarCheck size={16} /> Build my plan
        </Button>
      </div>
    </Card>
  )
}
