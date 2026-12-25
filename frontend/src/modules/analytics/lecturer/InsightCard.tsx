import { Search } from 'lucide-react'
import { Card } from '../../../components/Card'
import { AreaTrend } from '../../../components/charts/AreaTrend'
import { formatDate } from '../../../lib/format'
import type { StudentInsight } from '../api/classApi'
import { trendLabel } from '../shared/progressLabels'
import { RecommendationItem } from '../shared/RecommendationItem'
import { StatusBadge } from '../shared/TopicBadges'
import { TopicList } from '../shared/TopicList'

/** Everything about one student. */
export function InsightCard({ insight, cid }: { insight: StudentInsight; cid: number }) {
  return (
    <Card title={`${insight.student.fullName} · ${insight.student.studentNumber ?? ''}`} icon={Search}>
      <div className="row">
        <span className="big-number">
          {insight.performance.overallPercentage ?? '—'}
          {insight.performance.overallPercentage != null ? '%' : ''}
        </span>
        <span className="small muted">
          {insight.performance.assessmentCount} results · {trendLabel[insight.performance.trend]} · practice{' '}
          {insight.practice.correct}/{insight.practice.attempted} correct
        </span>
      </div>
      {insight.performance.history.length > 1 ? (
        <AreaTrend
          height={150}
          data={insight.performance.history.map((h) => ({
            date: formatDate(h.releasedAt),
            pct: Number(h.percentage),
          }))}
          xKey="date"
          series={[{ key: 'pct', label: 'Score' }]}
          unit="%"
        />
      ) : null}
      <strong className="small">Topics</strong>
      {insight.topics.length ? (
        <TopicList topics={insight.topics} />
      ) : (
        <p className="muted">No topic results.</p>
      )}
      {insight.recommendations.length ? (
        <>
          <strong className="small">System suggestions for this student</strong>
          {insight.recommendations.map((r) => (
            <RecommendationItem
              key={r.id}
              rec={{ ...r, courseId: cid, topicId: 0, status: 'NEW', resources: [], createdAt: '' }}
            />
          ))}
        </>
      ) : null}
      {insight.topics.some((t) => t.status === 'WEAK') ? (
        <div className="row small mt">
          {insight.topics
            .filter((t) => t.status === 'WEAK')
            .map((t) => (
              <StatusBadge key={t.topicId} status={t.status} />
            ))}
        </div>
      ) : null}
    </Card>
  )
}
