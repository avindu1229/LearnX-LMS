import { Layers } from 'lucide-react'
import { Card } from '../../../components/Card'
import { EmptyState } from '../../../components/Messages'

/** Shown when the course has no topics yet. */
export function NoTopics({ manage }: { manage: boolean }) {
  return (
    <Card>
      <EmptyState title="No topics yet" icon={Layers}>
        {manage
          ? 'Add the first topic, then upload materials to it.'
          : 'The lecturer has not added topics yet.'}
      </EmptyState>
    </Card>
  )
}
