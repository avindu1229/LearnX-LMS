import { useState } from 'react'
import { notify } from '../../../lib/notify'
import { errorMessage } from '../../../lib/useApi'
import { type CourseDetail, coursesApi } from '../api/coursesApi'

/** Publishes or archives the course. */
export function useCourseStatus(course: CourseDetail, onChange: () => void) {
  const [busy, setBusy] = useState(false)
  const setStatus = async (status: string) => {
    setBusy(true)
    try {
      await coursesApi.setStatus(course.id, status)
      notify.success(`Course ${status.toLowerCase()}.`)
      onChange()
    } catch (e) {
      notify.error(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }
  return { busy, setStatus }
}
