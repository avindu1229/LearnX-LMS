import { Presentation } from 'lucide-react'
import { Card } from '../../../components/Card'
import { EmptyState } from '../../../components/Messages'

/** Shown to a lecturer who has no course yet. */
export function NoClasses() {
  return (
    <Card>
      <EmptyState title="No courses yet" icon={Presentation}>
        Class insights appear when you teach a course and release an exam.
      </EmptyState>
    </Card>
  )
}
