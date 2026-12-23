import { ArrowRight, GraduationCap, Users } from 'lucide-react'
import { Link } from 'react-router'
import { plural } from '../../../lib/format'
import type { Subject } from '../api/coursesApi'
import { CourseCover } from '../shared/CourseCover'

/** One course on the admin's page, for example Physics. A click shows its lecturers. */
export function SubjectCard({ subject }: { subject: Subject }) {
  return (
    <Link to={`/admin/courses/${subject.id}`} className="course-card">
      <CourseCover course={{ id: subject.id, subject }} note={subject.description ?? ''} />
      <div className="course-card-body">
        <div className="row-between small">
          <span className="meta">
            <span>
              <Users size={14} /> {plural(subject.lecturerCount, 'lecturer')}
            </span>
            <span>
              <GraduationCap size={14} /> {plural(subject.studentCount, 'student')}
            </span>
          </span>
          <strong className="course-card-go">
            Open <ArrowRight size={14} />
          </strong>
        </div>
      </div>
    </Link>
  )
}
