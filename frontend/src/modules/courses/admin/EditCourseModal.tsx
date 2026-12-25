import { Modal } from '../../../components/Modal'
import { notify } from '../../../lib/notify'
import { useApi } from '../../../lib/useApi'
import { Loader } from '../../../components/Loader'
import { courseAdminApi } from '../api/courseAdminApi'
import { type CourseSummary, coursesApi } from '../api/coursesApi'
import { CourseDetailsForm } from './CourseDetailsForm'

/** What EditCourseModal needs. Without a course the window is closed. */
type EditCourseModalProps = { course: CourseSummary | null; onClose: () => void; onSaved: () => void }

/** The window where an admin changes the title, the grade and the other details. */
export function EditCourseModal({ course, onClose, onSaved }: EditCourseModalProps) {
  const done = () => {
    notify.success('Saved.')
    onClose()
    onSaved()
  }
  return (
    <Modal open={course !== null} title={`Edit ${course?.title ?? ''}`} onClose={onClose} wide>
      {course ? <LoadedForm id={course.id} onDone={done} /> : null}
    </Modal>
  )
}

/** Loads the full course first, because the list does not have the description. */
function LoadedForm({ id, onDone }: { id: number; onDone: () => void }) {
  const state = useApi(() => coursesApi.course(id), [id])
  return (
    <Loader state={state}>
      {(course) => (
        <CourseDetailsForm
          course={course}
          save={async (input) => {
            await courseAdminApi.update(id, input)
            onDone()
          }}
        />
      )}
    </Loader>
  )
}
