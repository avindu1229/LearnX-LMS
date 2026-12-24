import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import type { ApiState } from '../../../lib/useApi'
import type { ClassTopic } from '../api/classApi'
import { TopicRow } from '../shared/TopicList'

/** How well the class knows each topic. */
export function ClassTopicsCard({ topics }: { topics: ApiState<ClassTopic[]> }) {
  return (
    <Card title="Topics (class average)">
      <Loader state={topics}>
        {(list) =>
          list.every((t) => t.classPercentage == null) ? (
            <p className="muted">No topic results yet.</p>
          ) : (
            list
              .filter((t) => t.classPercentage != null)
              .sort((a, b) => Number(a.classPercentage) - Number(b.classPercentage))
              .map((t) => (
                <TopicRow
                  key={t.topicId}
                  name={t.topicName}
                  sub={`${t.studentsWeak} of ${t.studentsAssessed} students weak`}
                  percent={Number(t.classPercentage)}
                  status={t.status!}
                />
              ))
          )
        }
      </Loader>
    </Card>
  )
}
