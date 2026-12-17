import { Alert, Card, EmptyState, Loader, PageHeader } from '../../components/ui'
import { useApi } from '../../lib/useApi'
import { analyticsApi } from './api'
import { TopicRow } from './parts'

/** Module 4: class-wide weak topics for the lecturer's own courses (owner: M4). */
export function LecturerInsightsPage() {
  const state = useApi(analyticsApi.insights, [])
  return (
    <>
      <PageHeader title="Class insights" subtitle="Which topics your class finds hardest." />
      <div className="demo-note"><Alert kind="info">Showing demo data. It will switch to your real class results when the analytics API is connected.</Alert></div>
      <Loader state={state}>{(courses) => courses.length === 0 ? <Card><EmptyState title="No data yet">Insights appear after results are released.</EmptyState></Card> : (
        <div className="grid-2">
          {courses.map((c) => (
            <Card key={c.courseId} title={`${c.courseCode} · ${c.title}`}>
              {[...c.topics].sort((a, b) => a.classAverage - b.classAverage).map((t) => (
                <TopicRow key={t.topicId} name={t.topicName} sub={`${t.studentsStruggling} of ${t.studentsTotal} students struggling`} percent={t.classAverage} status={t.status} />
              ))}
            </Card>
          ))}
        </div>
      )}</Loader>
    </>
  )
}
