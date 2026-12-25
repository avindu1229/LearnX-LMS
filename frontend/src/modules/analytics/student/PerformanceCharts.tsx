import { ChartLine } from 'lucide-react'
import { Card } from '../../../components/Card'
import type { Performance } from '../api/progressApi'
import { RateBar } from '../shared/RateBar'
import { ScoreTrend } from '../shared/ScoreTrend'

/** My marks over time. With two or more courses it also compares the courses. */
export function PerformanceCharts({ performance }: { performance: Performance }) {
  const points = performance.history.map((h) => ({
    title: h.title,
    date: h.releasedAt,
    score: Number(h.percentage),
  }))
  return (
    <Card title="My results over time" icon={ChartLine}>
      <ScoreTrend points={points} height={290} />
      {performance.courses.length > 1 ? (
        <div className="stack mt">
          {performance.courses.map((c) => (
            <RateBar key={c.courseId} label={c.title} percent={Number(c.percentage)} />
          ))}
        </div>
      ) : null}
    </Card>
  )
}
