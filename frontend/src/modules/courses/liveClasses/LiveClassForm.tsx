import { type FormEvent, useState } from 'react'
import { Button } from '../../../components/Button'
import { TextField } from '../../../components/FormFields'
import { Alert } from '../../../components/Messages'
import { toLocalInput } from '../../../lib/format'
import { errorMessage } from '../../../lib/useApi'
import { type LiveClass, liveClassesApi } from '../api/liveClassesApi'
import { LiveTimeField } from './LiveTimeField'
import { WhoCanJoin } from './WhoCanJoin'

/** The class and the month of the page where the form is open. `day` is set when the date is already chosen. */
type Place = { packageId: number | null; period?: string; day?: string }

/** What LiveClassForm needs. Without `live` it adds a new one. With `place` the class is already known. */
type LiveClassFormProps = { courseId: number; live?: LiveClass; place?: Place; onSaved: () => void }

/** Add or change a live class: title, time, Zoom link, and who can join. */
export function LiveClassForm({ courseId, live, place, onSaved }: LiveClassFormProps) {
  const day = place?.day
  const [title, setTitle] = useState(live?.title ?? '')
  const [startsAt, setStartsAt] = useState(live ? toLocalInput(live.startsAt) : '')
  const [minutes, setMinutes] = useState(live?.minutes ?? 60)
  const [joinLink, setJoinLink] = useState(live?.joinLink ?? '')
  const [packageId, setPackageId] = useState((live ?? place)?.packageId ?? 0)
  const [error, setError] = useState<string | null>(null)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    // The lecturer can choose another day after typing the time, so the day is taken from the calendar.
    const input = {
      title,
      startsAt: new Date(day ? `${day}T${startsAt.slice(11)}` : startsAt).toISOString(),
      minutes,
      joinLink,
      packageId: packageId || null,
    }
    try {
      if (live) await liveClassesApi.update(live.id, input)
      else await liveClassesApi.create(courseId, input)
      onSaved()
    } catch (err) {
      setError(errorMessage(err))
    }
  }
  return (
    <form className="form" onSubmit={submit}>
      {error ? <Alert>{error}</Alert> : null}
      <TextField
        label="Title"
        name="title"
        required
        minLength={2}
        maxLength={150}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <div className="form-row">
        <LiveTimeField day={day} period={place?.period} value={startsAt} onChange={setStartsAt} />
        <TextField
          label="Minutes"
          name="minutes"
          type="number"
          required
          min={15}
          max={480}
          value={minutes}
          onChange={(e) => setMinutes(Number(e.target.value))}
        />
      </div>
      <TextField
        label="Zoom link"
        name="joinLink"
        type="url"
        required
        placeholder="https://"
        value={joinLink}
        onChange={(e) => setJoinLink(e.target.value)}
      />
      {place ? null : <WhoCanJoin courseId={courseId} value={packageId} onChange={setPackageId} />}
      <p className="muted small">
        {packageId ? 'Only students who have this month can join.' : 'Every student of the course can join.'}
      </p>
      <div className="form-actions">
        <Button type="submit">Save live class</Button>
      </div>
    </form>
  )
}
