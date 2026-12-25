import { Archive } from 'lucide-react'
import { Button } from '../../../components/Button'
import type { CourseDetail } from '../api/coursesApi'
import { useCourseStatus } from './useCourseStatus'

/** The question before a course is archived. */
const question =
  'Archive this course? It leaves the Course marketplace and your students cannot open it. ' +
  'Nothing is deleted. You can put it back from My courses.'

/** A button in the settings to take a course away from students. It always asks first. */
export function ArchiveCourse({ course, onChange }: { course: CourseDetail; onChange: () => void }) {
  const { busy, setStatus } = useCourseStatus(course, onChange)
  return (
    <section className="card setting-row">
      <div>
        <h3>Archive this course</h3>
        <p className="muted">Use this when you do not teach it any more. Nothing is deleted.</p>
      </div>
      <Button
        variant="secondary"
        loading={busy}
        onClick={() => window.confirm(question) && void setStatus('ARCHIVED')}
      >
        <Archive size={16} /> Archive course
      </Button>
    </section>
  )
}
