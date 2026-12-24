import { useState } from 'react'
import { useCurrentUser } from '../../../app/AuthContext'
import { Button } from '../../../components/Button'
import { SelectField, TextArea, TextField } from '../../../components/FormFields'
import { toLocalInput } from '../../../lib/format'
import { useApi } from '../../../lib/useApi'
import { coursesApi } from '../../courses/api/coursesApi'
import type { Announcement } from '../api/announcementsApi'
import { PriorityOptions } from './PriorityOptions'
import { type Draft, useSaveAnnouncement } from './useSaveAnnouncement'

/** Write or change an announcement. */
export function AnnouncementForm({ initial, onSaved }: { initial?: Announcement; onSaved: () => void }) {
  const user = useCurrentUser()
  const courses = useApi(coursesApi.mine, [])
  const [v, setV] = useState<Draft>(() => ({
    courseId: initial?.courseId ?? 0,
    title: initial?.title ?? '',
    content: initial?.content ?? '',
    priority: initial?.priority ?? 'NORMAL',
    expiresAt: initial?.expiresAt ? toLocalInput(initial.expiresAt).slice(0, 10) : '',
    sendEmail: false,
  }))
  const [busy, setBusy] = useState(false)
  const courseId = v.courseId || (user.role === 'admin' ? 0 : courses.data?.[0]?.id || 0)
  const { save } = useSaveAnnouncement(setBusy, courseId, v, initial, onSaved)
  return (
    <form className="stack" onSubmit={save}>
      {initial ? null : (
        <SelectField
          label="Who sees it"
          value={courseId}
          onChange={(e) => setV({ ...v, courseId: Number(e.target.value) })}
        >
          {user.role === 'admin' ? <option value={0}>Everyone on LearnX</option> : null}
          {(courses.data ?? []).map((c) => (
            <option key={c.id} value={c.id}>
              Students of {c.title}
            </option>
          ))}
        </SelectField>
      )}
      <TextField
        label="Title"
        value={v.title}
        onChange={(e) => setV({ ...v, title: e.target.value })}
        required
        minLength={3}
        maxLength={150}
      />
      <TextArea
        label="Message"
        value={v.content}
        onChange={(e) => setV({ ...v, content: e.target.value })}
        required
        minLength={3}
        maxLength={5000}
        rows={5}
      />
      <PriorityOptions values={v} setValues={setV} />
      <Button loading={busy}>{initial ? 'Save changes' : 'Publish'}</Button>
    </form>
  )
}
