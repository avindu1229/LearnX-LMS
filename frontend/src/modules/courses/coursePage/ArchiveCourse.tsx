import { Archive } from 'lucide-react'
import { Button } from '../../../components/Button'
import type { CourseDetail } from '../api/coursesApi'
import { useCourseStatus } from './useCourseStatus'

/** The question before a course is archived. */
const question =
  'Archive this course? It leaves the Course marketplace and your students cannot open it. ' +
  'Nothing is deleted. You can put it back from My courses.'

/** A small button at the end of the page to take a course away from students. It always asks first. */
export function ArchiveCourse({ course, onChange }: { course: CourseDetail; onChange: () => void }) {
  const { busy, setStatus } = useCourseStatus(course, onChange)
  return (
    <p className="archive-course">
      <span className="muted">You do not teach this course any more?</span>
      <Button
        variant="ghost"
        className="btn-sm"
        loading={busy}
        onClick={() => window.confirm(question) && void setStatus('ARCHIVED')}
      >
        <Archive size={14} /> Archive course
      </Button>
    </p>
  )
}
