import { Alert, Card, EmptyState, Loader, PageHeader, StatCard } from '../../components/ui'
import { useApi } from '../../lib/useApi'
import { analyticsApi } from './api'
import { HistoryChart, ReadinessRing, RecommendationItem, TopicList } from './parts'

/** Module 4: a student's topic strengths, history, recommendations and readiness (owner: M4). */
export function StudentProgressPage() {
  const topics = useApi(analyticsApi.topics, [])
  const history = useApi(analyticsApi.history, [])
  const recs = useApi(analyticsApi.recommendations, [])
  const readiness = useApi(analyticsApi.readiness, [])

  return (
    <>
      <PageHeader title="My progress" subtitle="Your strong and weak topics, based on your released exam results." />
      <div className="demo-note"><Alert kind="info">Showing demo data. It will switch to your real results when the analytics API is connected.</Alert></div>

      <Loader state={topics}>{(list) => (
        <div className="stats" style={{ marginBottom: '1.25rem' }}>
          <StatCard label="Topics tracked" value={list.length} />
          <StatCard label="Strong" value={list.filter((t) => t.status === 'STRONG').length} tone="green" />
          <StatCard label="Good" value={list.filter((t) => t.status === 'GOOD').length} tone="amber" />
          <StatCard label="Weak" value={list.filter((t) => t.status === 'WEAK').length} tone="red" />
        </div>
      )}</Loader>

      <div className="grid-2">
        <Card title="Topic strengths">
          <Loader state={topics}>{(list) => list.length === 0 ? <EmptyState title="No results yet">Your topics appear after your first result is released.</EmptyState> : <TopicList topics={list} />}</Loader>
        </Card>
        <div style={{ display: 'grid', gap: '1.25rem' }}>
          <Card title="Exam readiness">
            <Loader state={readiness}>{(r) => (
              <div className="ready">
                <ReadinessRing score={r.score} />
                <div><strong>{r.label}</strong><p className="muted" style={{ margin: '0.25rem 0 0' }}>Next: {r.nextAssessment} on {r.assessmentDate}</p></div>
              </div>
            )}</Loader>
          </Card>
          <Card title="What to study">
            <Loader state={recs}>{(list) => list.length === 0 ? <EmptyState title="You are on track" /> : list.map((r) => <RecommendationItem key={r.id} rec={r} />)}</Loader>
          </Card>
        </div>
      </div>

      <div style={{ marginTop: '1.25rem' }}>
        <Card title="Progress over time">
          <Loader state={history}>{(series) => <HistoryChart series={series} />}</Loader>
        </Card>
      </div>
    </>
  )
}
