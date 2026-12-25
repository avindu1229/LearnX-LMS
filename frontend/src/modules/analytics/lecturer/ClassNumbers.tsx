import { BadgeCheck, ChartLine, ClipboardCheck, TriangleAlert, Users } from 'lucide-react'
import { Card } from '../../../components/Card'
import { StatCard } from '../../../components/StatCard'
import type { ClassOverview } from '../api/classApi'
import { RateBar } from '../shared/RateBar'
import { ScoreTrend } from '../shared/ScoreTrend'

/** The main numbers of the class as tiles. */
export function ClassNumbers({ overview, struggling }: { overview: ClassOverview; struggling: number }) {
  const passRate = overview.passRate
  return (
    <div className="m4-kpis">
      <StatCard label="Students" value={overview.studentCount} icon={Users} />
      <StatCard label="Students with results" value={overview.assessedCount} icon={ClipboardCheck} tone="sky" />
      <StatCard
        label="Pass rate"
        value={passRate == null ? 'None yet' : Number(passRate)}
        suffix="%"
        icon={BadgeCheck}
        tone="green"
      />
      <StatCard label="Students with a weak topic" value={struggling} icon={TriangleAlert} tone="red" />
    </div>
  )
}

/** The class average after each exam, and how many students are in each score band. */
export function ClassCharts({ overview }: { overview: ClassOverview }) {
  const points = overview.trend.map((t) => ({ title: t.title, date: t.date, score: Number(t.average) }))
  return (
    <div className="m4-split">
      <Card title="Class average after each exam" icon={ChartLine}>
        <ScoreTrend points={points} height={260} />
      </Card>
      <Card title="Students by average score" icon={Users}>
        <div className="stack">
          {overview.distribution.map((band) => (
            <RateBar
              key={band.band}
              label={`${band.band.replace('-', ' to ')}%`}
              percent={(100 * band.count) / Math.max(1, overview.assessedCount)}
              text={`${band.count} of ${overview.assessedCount} students`}
            />
          ))}
        </div>
      </Card>
    </div>
  )
}
