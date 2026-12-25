import { ChartLine, Layers, Lightbulb } from 'lucide-react'
import { Card } from '../../../components/Card'
import { plural } from '../../../lib/format'
import type { StudentInsight } from '../api/classApi'
import { trendLabel } from '../shared/progressLabels'
import { RecommendationItem } from '../shared/RecommendationItem'
import { ScoreRing } from '../shared/ScoreRing'
import { ScoreTrend } from '../shared/ScoreTrend'
import { TopicList } from '../shared/TopicList'
import '../styles/people.css'

/** Everything about one student: average, results, topics and suggestions. */
export function InsightCard({ insight }: { insight: StudentInsight }) {
  const points = insight.performance.history.map((h) => ({
    title: h.title,
    date: h.releasedAt,
    score: Number(h.percentage),
  }))
  return (
    <div className="stack">
      <ProfileTop insight={insight} />
      <Card title="Results over time" icon={ChartLine}>
        <ScoreTrend points={points} height={200} />
      </Card>
      <Card title="Topics, weakest first" icon={Layers}>
        {insight.topics.length ? (
          <TopicList topics={insight.topics} />
        ) : (
          <p className="muted">No topic results yet.</p>
        )}
      </Card>
      {insight.recommendations.length ? (
        <Card title="What the system suggests to this student" icon={Lightbulb}>
          <div className="tips">
            {insight.recommendations.map((r) => (
              <RecommendationItem key={r.id} rec={r} />
            ))}
          </div>
        </Card>
      ) : null}
    </div>
  )
}

/** The name, the average and three short facts. */
function ProfileTop({ insight }: { insight: StudentInsight }) {
  const { student, performance, practice } = insight
  return (
    <Card>
      <div className="profile-top">
        {performance.overallPercentage == null ? null : (
          <ScoreRing value={performance.overallPercentage} label="average" size={112} />
        )}
        <div className="profile-text">
          <div>
            <h2>{student.fullName}</h2>
            <span className="muted">{student.studentNumber}</span>
          </div>
          <div className="row">
            <span className="badge badge-blue">{trendLabel[performance.trend]}</span>
            <span className="badge badge-gray">{plural(performance.assessmentCount, 'exam result')}</span>
            <span className="badge badge-gray">
              Practice: {practice.correct} of {practice.attempted} correct
            </span>
          </div>
        </div>
      </div>
    </Card>
  )
}
