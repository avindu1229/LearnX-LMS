import { Pencil, Sparkles } from 'lucide-react'
import type { Dispatch, SetStateAction } from 'react'
import { Link } from 'react-router'
import { Badge } from '../../../components/Badge'
import { Button } from '../../../components/Button'
import { PageHeader } from '../../../components/PageHeader'
import type { CourseDetail } from '../api/coursesApi'

/** What CourseHeader needs. */
type CourseHeaderProps = {
  course: CourseDetail
  manage: boolean
  setEditing: Dispatch<SetStateAction<boolean>>
  busy: boolean
  setStatus: (status: string) => Promise<void>
}

/** The course title, the lecturer and the buttons. */
export function CourseHeader({ course, manage, setEditing, busy, setStatus }: CourseHeaderProps) {
  return (
    <PageHeader
      title={course.title}
      subtitle={
        <span className="row">
          <span className="badge badge-blue">{course.courseCode}</span>
          <Badge value={course.status} />
          <span>
            {course.subject.name} · {course.lecturer.fullName}
            {course.semester ? ` · ${course.semester}` : ''}
            {course.academicYear ? ` ${course.academicYear}` : ''}
          </span>
        </span>
      }
      actions={
        manage ? (
          <StatusButtons setEditing={setEditing} course={course} busy={busy} setStatus={setStatus} />
        ) : (
          <>
            <Link className="btn btn-ai" to={`/ask-my-course?course=${course.id}`}>
              <Sparkles size={15} /> Ask this course
            </Link>
            <Link className="btn btn-secondary" to={`/practice?course=${course.id}`}>
              Practice
            </Link>
          </>
        )
      }
    />
  )
}

/** What StatusButtons needs. */
type StatusButtonsProps = {
  setEditing: Dispatch<SetStateAction<boolean>>
  course: CourseDetail
  busy: boolean
  setStatus: (status: string) => Promise<void>
}

/** Edit, publish or archive the course. */
function StatusButtons({ setEditing, course, busy, setStatus }: StatusButtonsProps) {
  return (
    <>
      <Button variant="secondary" onClick={() => setEditing(true)}>
        <Pencil size={15} /> Edit
      </Button>
      {course.status !== 'PUBLISHED' ? (
        <Button loading={busy} onClick={() => setStatus('PUBLISHED')}>
          Publish
        </Button>
      ) : (
        <Button variant="secondary" loading={busy} onClick={() => setStatus('ARCHIVED')}>
          Archive
        </Button>
      )}
    </>
  )
}
