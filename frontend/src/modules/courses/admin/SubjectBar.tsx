import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { notify } from '../../../lib/notify'
import { errorMessage, useApi } from '../../../lib/useApi'
import { coursesApi, type Subject } from '../api/coursesApi'
import { subjectLook } from '../shared/courseLook'
import { type SubjectFormState, SubjectModal } from './SubjectModal'

/** What SubjectBar needs. */
type SubjectBarProps = { subjectId?: number; setSubjectId: (id: number | undefined) => void }

/** All subjects as buttons. Click one to see only its courses, and to edit or delete it. */
export function SubjectBar({ subjectId, setSubjectId }: SubjectBarProps) {
  const subjects = useApi(coursesApi.subjects, [])
  const [form, setForm] = useState<SubjectFormState>({ open: false })
  const list = subjects.data ?? []
  const chosen = list.find((s) => s.id === subjectId)

  const remove = async (s: Subject) => {
    if (!window.confirm(`Delete subject "${s.name}"?`)) return
    try {
      await coursesApi.deleteSubject(s.id)
      setSubjectId(undefined)
      subjects.reload()
    } catch (e) {
      notify.error(errorMessage(e))
    }
  }

  return (
    <div className="subject-bar">
      <button className={`chip ${chosen ? '' : 'on'}`} onClick={() => setSubjectId(undefined)}>
        All subjects
      </button>
      {list.map((s) => {
        const Icon = subjectLook(s.name).icon
        return (
          <button
            key={s.id}
            className={`chip ${s.id === subjectId ? 'on' : ''}`}
            onClick={() => setSubjectId(s.id)}
          >
            <Icon size={15} /> {s.name} <small>{s.courseCount}</small>
          </button>
        )
      })}
      <button className="chip chip-add" onClick={() => setForm({ open: true })}>
        <Plus size={15} /> New subject
      </button>
      {chosen ? (
        <span className="subject-tools">
          <button
            className="icon-btn"
            aria-label="Edit subject"
            onClick={() => setForm({ open: true, subject: chosen })}
          >
            <Pencil size={15} />
          </button>
          <button className="icon-btn" aria-label="Delete subject" onClick={() => remove(chosen)}>
            <Trash2 size={15} />
          </button>
        </span>
      ) : null}
      <SubjectModal subjectForm={form} setSubjectForm={setForm} subjects={subjects} />
    </div>
  )
}
