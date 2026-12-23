import { Library, Pencil, Plus, Trash2 } from 'lucide-react'
import type { Dispatch, SetStateAction } from 'react'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import type { ApiState } from '../../../lib/useApi'
import type { Subject } from '../api/coursesApi'
import type { SubjectFormState } from './SubjectModal'

/** All subjects. */
export function SubjectsCard({
  setSubjectForm,
  subjects,
  deleteSubject,
}: {
  setSubjectForm: Dispatch<SetStateAction<SubjectFormState>>
  subjects: ApiState<Subject[]>
  deleteSubject: (s: Subject) => Promise<void>
}) {
  return (
    <Card
      title="Subjects"
      icon={Library}
      actions={
        <Button className="btn-sm" onClick={() => setSubjectForm({ open: true })}>
          <Plus size={14} /> Add
        </Button>
      }
    >
      <Loader state={subjects}>
        {(list) => (
          <ul className="list">
            {list.map((s) => (
              <SubjectRow
                key={s.id}
                subject={s}
                setSubjectForm={setSubjectForm}
                deleteSubject={deleteSubject}
              />
            ))}
          </ul>
        )}
      </Loader>
    </Card>
  )
}

/** One subject with an edit and a delete button. */
function SubjectRow({
  subject,
  setSubjectForm,
  deleteSubject,
}: {
  subject: Subject
  setSubjectForm: Dispatch<SetStateAction<SubjectFormState>>
  deleteSubject: (s: Subject) => Promise<void>
}) {
  return (
    <li>
      <div className="list-main">
        <strong>{subject.name}</strong>
        <span className="muted small">{subject.courseCount} courses</span>
      </div>
      <span className="row">
        <button
          className="icon-btn"
          aria-label="Edit subject"
          onClick={() => setSubjectForm({ open: true, subject: subject })}
        >
          <Pencil size={15} />
        </button>
        <button className="icon-btn" aria-label="Delete subject" onClick={() => deleteSubject(subject)}>
          <Trash2 size={15} />
        </button>
      </span>
    </li>
  )
}
