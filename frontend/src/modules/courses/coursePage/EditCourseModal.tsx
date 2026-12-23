import type { Dispatch, SetStateAction } from 'react'
import { Modal } from '../../../components/Modal'
import { notify } from '../../../lib/notify'
import { type CourseDetail, coursesApi } from '../api/coursesApi'
import { CourseForm } from '../courses/CourseForm'

/** What EditCourseModal needs. */
type EditCourseModalProps = {
  editing: boolean
  setEditing: Dispatch<SetStateAction<boolean>>
  course: CourseDetail
  onChange: () => void
}

/** The window to change the course. */
export function EditCourseModal({ editing, setEditing, course, onChange }: EditCourseModalProps) {
  return (
    <Modal open={editing} title="Edit course" onClose={() => setEditing(false)} wide>
      <CourseForm
        course={course}
        save={async (input) => {
          await coursesApi.update(course.id, input)
          setEditing(false)
          notify.success('Course saved.')
          onChange()
        }}
      />
    </Modal>
  )
}
