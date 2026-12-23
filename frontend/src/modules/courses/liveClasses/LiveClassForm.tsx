import { type FormEvent, useState } from 'react'
import { Button } from '../../../components/Button'
import { TextField } from '../../../components/FormFields'
import { Alert } from '../../../components/Messages'
import { toLocalInput } from '../../../lib/format'
import { errorMessage, useApi } from '../../../lib/useApi'
import { type LiveClass, liveClassesApi } from '../api/liveClassesApi'
import { packagesApi } from '../api/packagesApi'
import { Choices } from '../shared/Choices'

/** What LiveClassForm needs. Without a class it adds a new one. */
type LiveClassFormProps = { courseId: number; live?: LiveClass; onSaved: () => void }

/** Add or change a live class: title, time, Zoom link, and who can join. */
export function LiveClassForm({ courseId, live, onSaved }: LiveClassFormProps) {
  const packages = useApi(() => packagesApi.packages(courseId), [courseId])
  const [title, setTitle] = useState(live?.title ?? '')
  const [startsAt, setStartsAt] = useState(live ? toLocalInput(live.startsAt) : '')
  const [minutes, setMinutes] = useState(live?.minutes ?? 60)
  const [joinLink, setJoinLink] = useState(live?.joinLink ?? '')
  const [packageId, setPackageId] = useState(live?.packageId ?? 0)
  const [error, setError] = useState<string | null>(null)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const input = {
      title,
      startsAt: new Date(startsAt).toISOString(),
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
  const choices = (packages.data ?? []).map((p) => ({ value: p.id, label: p.name }))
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
        <TextField
          label="Date and time"
          name="startsAt"
          type="datetime-local"
          required
          value={startsAt}
          onChange={(e) => setStartsAt(e.target.value)}
        />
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
      <Choices
        label="Who can join?"
        value={packageId}
        options={[{ value: 0, label: 'Every student' }, ...choices]}
        onChange={setPackageId}
      />
      <p className="muted small">With a package, only students who have the month of this date can join.</p>
      <div className="form-actions">
        <Button type="submit">Save live class</Button>
      </div>
    </form>
  )
}
