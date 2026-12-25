import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../../components/Button'
import type { CourseDetail } from '../api/coursesApi'
import { AskForClassModal } from '../classes/AskForClassModal'
import { ArchiveCourse } from './ArchiveCourse'

/** Things the lecturer needs only sometimes. They have their own tab, so the lessons stay easy to see. */
export function CourseSettings({ course, onChange }: { course: CourseDetail; onChange: () => void }) {
  const [asking, setAsking] = useState(false)
  return (
    <div className="stack">
      <section className="card setting-row">
        <div>
          <h3>Ask for another class</h3>
          <p className="muted">For example a revision class or a paper class. An admin adds it for you.</p>
        </div>
        <Button variant="secondary" onClick={() => setAsking(true)}>
          <Plus size={16} /> Ask for a class
        </Button>
      </section>
      {course.status === 'PUBLISHED' && !course.hiddenReason ? (
        <ArchiveCourse course={course} onChange={onChange} />
      ) : null}
      {asking ? <AskForClassModal courseId={course.id} onClose={() => setAsking(false)} /> : null}
    </div>
  )
}
