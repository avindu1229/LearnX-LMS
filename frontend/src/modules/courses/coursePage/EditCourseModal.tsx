import type { Dispatch, SetStateAction } from 'react'
import type { CurrentUser } from '../../../app/types'
import { Modal } from '../../../components/Modal'
import { notify } from '../../../lib/notify'
import type { CourseDetail } from '../api/coursesApi'
import { CourseForm } from '../courses/CourseForm'

/** What EditCourseModal needs. */
type EditCourseModalProps = {
  editing: boolean
  setEditing: Dispatch<SetStateAction<boolean>>
  course: CourseDetail
  user: CurrentUser
  onChange: () => void
}

/** The window to change the course. */
export function EditCourseModal({ editing, setEditing, course, user, onChange }: EditCourseModalProps) {
  return (
    <Modal open={editing} title="Edit course" onClose={() => setEditing(false)} wide>
      <CourseForm
        course={course}
        admin={user.role === 'admin'}
        onSaved={() => {
          setEditing(false)
          notify.success('Course saved.')
          onChange()
        }}
      />
    </Modal>
  )
}
