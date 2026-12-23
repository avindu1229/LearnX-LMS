import { Layers } from 'lucide-react'
import { Card } from '../../../components/Card'
import { EmptyState } from '../../../components/Messages'

/** Shown to a student while the course has no topics yet. */
export function NoTopics() {
  return (
    <Card>
      <EmptyState title="No topics yet" icon={Layers}>
        The lecturer has not added topics yet.
      </EmptyState>
    </Card>
  )
}
