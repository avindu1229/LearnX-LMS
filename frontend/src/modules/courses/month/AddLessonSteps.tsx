import { type ReactNode, useState } from 'react'
import { TextField } from '../../../components/FormFields'
import type { LessonsData } from '../api/monthsApi'
import { LiveClassForm } from '../liveClasses/LiveClassForm'
import { AddLessonForm } from './AddLessonForm'
import { DayPicker } from './DayPicker'
import { type ItemType, lessonItems, toDateInput } from './lessonLook'
import { LessonTypes } from './LessonTypes'

/** What AddLessonSteps needs. `first` fills in what is known, for example after a live class. */
type AddLessonStepsProps = {
  data: LessonsData
  first: { type?: ItemType; title?: string; date?: string; topicId?: number }
  onSaved: () => void
}

/** Add a lesson in three steps: the date, the type, the details. The next step shows when one is done. */
export function AddLessonSteps({ data, first, onSaved }: AddLessonStepsProps) {
  const [day, setDay] = useState(first.date ?? '')
  const [type, setType] = useState<ItemType | null>(first.type ?? null)
  const period = data.month?.period
  const past = day < toDateInput(new Date())
  // A live class cannot stay chosen when the new day is over.
  const chosen = type === 'LIVE' && past ? null : type
  const place = { packageId: data.class?.id ?? null, period, day }
  return (
    <div className="add-steps">
      <Step number={1} title="Choose the date" answer={day ? longDate(day) : undefined}>
        {period ? (
          <DayPicker
            period={period}
            value={day}
            used={lessonItems(data).map((item) => toDateInput(item.date))}
            onChoose={setDay}
          />
        ) : (
          <TextField label="Date" type="date" value={day} onChange={(e) => setDay(e.target.value)} />
        )}
      </Step>
      {day ? (
        <Step number={2} title="What do you add?">
          <LessonTypes value={chosen} past={past} onChoose={setType} />
        </Step>
      ) : null}
      {day && chosen ? (
        <Step number={3} title="Fill in the details">
          {chosen === 'LIVE' ? (
            <LiveClassForm courseId={data.course.id} place={place} onSaved={onSaved} />
          ) : (
            <AddLessonForm
              key={chosen}
              data={data}
              type={chosen}
              date={day}
              title={first.title}
              topicId={first.topicId}
              onSaved={onSaved}
            />
          )}
        </Step>
      ) : null}
    </div>
  )
}

/** A date in words, like "Thursday 24 December". */
const longDate = (day: string) =>
  new Date(`${day}T00:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })

/** One step with its number. `answer` shows what was chosen. */
function Step(props: { number: number; title: string; answer?: string; children: ReactNode }) {
  return (
    <section>
      <h3>
        <span className="topic-number">{props.number}</span> {props.title}
        {props.answer ? <em>{props.answer}</em> : null}
      </h3>
      {props.children}
    </section>
  )
}
