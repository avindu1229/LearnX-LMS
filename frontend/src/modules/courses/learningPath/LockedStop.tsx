import { Lock } from 'lucide-react'
import { EmptyState } from '../../../components/Messages'
import { formatMonth } from '../../../lib/format'
import type { Topic } from '../api/coursesApi'

/** Shown inside a topic when the student does not have its month yet. */
export function LockedStop({ topic }: { topic: Topic }) {
  return (
    <EmptyState title="This month is not open for you yet" icon={Lock}>
      {topic.name} belongs to {formatMonth(topic.period ?? '')}, {topic.packageName}. It opens when you have
      this month, and then it stays open.
    </EmptyState>
  )
}
