import { Layers } from 'lucide-react'
import { Link } from 'react-router'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import type { ApiState } from '../../../lib/useApi'
import type { ClassTopic } from '../api/classApi'
import { TopicRow } from '../shared/TopicList'

/** How well the class knows each topic, the weakest first. */
export function ClassTopicsCard({ topics, cid }: { topics: ApiState<ClassTopic[]>; cid: number }) {
  return (
    <Card
      title="Topics, weakest first"
      icon={Layers}
      actions={
        <Link className="small" to={`/lecturer/heatmap?course=${cid}`}>
          Open heatmap
        </Link>
      }
    >
      <Loader state={topics}>
        {(list) => {
          const withResults = list
            .filter((t) => t.classPercentage != null)
            .sort((a, b) => Number(a.classPercentage) - Number(b.classPercentage))
          if (withResults.length === 0) return <p className="muted">No topic results yet.</p>
          return withResults.map((t) => (
            <TopicRow
              key={t.topicId}
              name={t.topicName}
              sub={`${t.studentsWeak} of ${t.studentsAssessed} students weak`}
              percent={Number(t.classPercentage)}
              status={t.status!}
            />
          ))
        }}
      </Loader>
    </Card>
  )
}
