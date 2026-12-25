import { Target } from 'lucide-react'
import { Card } from '../../../components/Card'
import { AreaTrend } from '../../../components/charts/AreaTrend'
import { BarCompare } from '../../../components/charts/BarCompare'
import { Loader } from '../../../components/Loader'
import { StatCard } from '../../../components/StatCard'
import type { ApiState } from '../../../lib/useApi'
import { type Performance, type TopicPerformance } from '../api/progressApi'
import { trendLabel } from '../shared/progressLabels'

/** My average, my trend and my marks per exam. */
export function PerformanceCharts({
  performance,
  topics,
}: {
  performance: Performance
  topics: ApiState<TopicPerformance[]>
}) {
  return (
    <div className="stack">
      <div className="grid-3" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))' }}>
        <StatCard
          label="Average result"
          value={Number(performance.overallPercentage)}
          suffix="%"
          icon={Target}
        />
        <StatCard label="Exams with results" value={performance.assessmentCount} tone="sky" />
        <StatCard
          label="Trend"
          value={trendLabel[performance.trend]}
          tone={
            performance.trend === 'DECLINING' ? 'red' : performance.trend === 'IMPROVING' ? 'green' : 'amber'
          }
          hint={
            performance.change != null
              ? `${performance.change > 0 ? '+' : ''}${performance.change} points`
              : undefined
          }
        />
        <Loader state={topics}>
          {(t) => (
            <StatCard label="Weak topics" value={t.filter((x) => x.status === 'WEAK').length} tone="red" />
          )}
        </Loader>
      </div>
      <div className="grid-2">
        <Card title="Results over time">
          <AreaTrend
            data={performance.history.map((h) => ({ exam: h.title, score: Number(h.percentage) }))}
            xKey="exam"
            series={[{ key: 'score', label: 'Score' }]}
            unit="%"
          />
        </Card>
        <Card title="By course">
          <BarCompare
            data={performance.courses.map((c) => ({ course: c.title, avg: Number(c.percentage) }))}
            xKey="course"
            series={[{ key: 'avg', label: 'Average' }]}
            unit="%"
          />
        </Card>
      </div>
    </div>
  )
}
