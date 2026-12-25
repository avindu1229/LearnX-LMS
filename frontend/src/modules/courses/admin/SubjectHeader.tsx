import { ArrowLeft, Pencil, Trash2, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Button } from '../../../components/Button'
import { notify } from '../../../lib/notify'
import { errorMessage } from '../../../lib/useApi'
import { coursesApi, type Subject } from '../api/coursesApi'
import { SubjectBanner } from './SubjectBanner'
import { SubjectModal } from './SubjectModal'

/** What SubjectHeader needs. */
type SubjectHeaderProps = {
  subject: Subject
  topicCount: number
  onChanged: () => void
  onAssign: () => void
}

/** The top of one course for the admin: its name, and the buttons to edit, delete and assign a lecturer. */
export function SubjectHeader({ subject, topicCount, onChanged, onAssign }: SubjectHeaderProps) {
  const navigate = useNavigate()
  const [editing, setEditing] = useState(false)
  const remove = async () => {
    if (!window.confirm(`Delete the course "${subject.name}"?`)) return
    try {
      await coursesApi.deleteSubject(subject.id)
      navigate('/admin/courses')
    } catch (e) {
      notify.error(errorMessage(e))
    }
  }
  return (
    <>
      <Link className="back-link" to="/admin/courses">
        <ArrowLeft size={15} /> All courses
      </Link>
      <SubjectBanner
        subject={subject}
        topicCount={topicCount}
        actions={
          <>
            <Button onClick={onAssign}>
              <UserPlus size={16} /> Assign a lecturer
            </Button>
            <Button variant="ghost" onClick={() => setEditing(true)}>
              <Pencil size={15} /> Edit
            </Button>
            {subject.courseCount === 0 ? (
              <Button variant="ghost" onClick={remove}>
                <Trash2 size={15} /> Delete
              </Button>
            ) : null}
          </>
        }
      />
      <SubjectModal
        open={editing}
        subject={subject}
        onClose={() => setEditing(false)}
        onSaved={() => {
          setEditing(false)
          onChanged()
        }}
      />
    </>
  )
}
