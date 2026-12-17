import { Card, EmptyState, Loader } from '../../components/ui'
import { useApi } from '../../lib/useApi'
import { analyticsApi } from './api'
import { PriorityBadge, TopicRow } from './parts'

/** Student dashboard card: the top recommendation. */
export function StudyNowWidget() {
  const state = useApi(analyticsApi.studyNow, [])
  return (
    <Card title="What should I study now?">
      <Loader state={state}>{(rec) => rec === null ? <EmptyState title="You are on track">No weak topics right now.</EmptyState> : (
        <div className="study-now">
          <PriorityBadge priority={rec.priority} />
          <h3>{rec.message}</h3>
          <p>{rec.reason}</p>
        </div>
      )}</Loader>
    </Card>
  )
}

/** Lecturer dashboard card: the weakest topics across the lecturer's courses. */
export function ClassInsightsWidget() {
  const state = useApi(analyticsApi.insights, [])
  return (
    <Card title="Class insights">
      <Loader state={state}>{(courses) => {
        const weakest = courses.flatMap((c) => c.topics.map((t) => ({ ...t, code: c.courseCode }))).sort((a, b) => a.classAverage - b.classAverage).slice(0, 3)
        return weakest.length === 0 ? <EmptyState title="No data yet" /> : <>{weakest.map((t) => (
          <TopicRow key={`${t.code}-${t.topicId}`} name={t.topicName} sub={t.code} percent={t.classAverage} status={t.status} />
        ))}</>
      }}</Loader>
    </Card>
  )
}
