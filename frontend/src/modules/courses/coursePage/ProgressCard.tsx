import { Layers } from 'lucide-react'
import { Card } from '../../../components/Card'
import { EmptyState } from '../../../components/Messages'

/** How many materials the student has finished. */
export function ProgressCard({ done, total }: { done: number; total: number }) {
  return (
    <Card className="mt">
      <div className="row-between">
        <strong>Your progress</strong>
        <span className="muted">
          {done} of {total} materials done
        </span>
      </div>
      <div className="progress progress-lg mt">
        <span style={{ width: `${Math.round((100 * done) / total)}%` }} />
      </div>
    </Card>
  )
}

/** Shown when the course has no topics yet. */
export function NoTopics({ manage }: { manage: boolean }) {
  return (
    <Card>
      <EmptyState title="No topics yet" icon={Layers}>
        {manage
          ? 'Add the first topic, then upload materials to it.'
          : 'Your lecturer has not added topics yet.'}
      </EmptyState>
    </Card>
  )
}
