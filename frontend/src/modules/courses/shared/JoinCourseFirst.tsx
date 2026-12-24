import { BookOpen } from 'lucide-react'
import { Link } from 'react-router'
import { Card } from '../../../components/Card'
import { EmptyState } from '../../../components/Messages'

/** Shown to a student who has no course yet. */
export function JoinCourseFirst() {
  return (
    <Card>
      <EmptyState title="Join a course first" icon={BookOpen}>
        This page works with the materials of your courses.{' '}
        <Link to="/student/register-courses">Find a course</Link>
      </EmptyState>
    </Card>
  )
}
