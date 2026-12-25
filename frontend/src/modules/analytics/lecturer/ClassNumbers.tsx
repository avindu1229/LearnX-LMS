import { Users } from 'lucide-react'
import { Card } from '../../../components/Card'
import { AreaTrend } from '../../../components/charts/AreaTrend'
import { BarCompare } from '../../../components/charts/BarCompare'
import { Alert } from '../../../components/Messages'
import { StatCard } from '../../../components/StatCard'
import type { ClassOverview } from '../api/classApi'

/** The main numbers of the class, with charts. */
export function ClassNumbers({ overview }: { overview: ClassOverview }) {
  return (
    <>
      <div className="grid-3" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))' }}>
        <StatCard label="Students" value={overview.studentCount} icon={Users} />
        <StatCard label="With results" value={overview.assessedCount} tone="sky" />
        <StatCard
          label="Class average"
          value={overview.classAverage == null ? '—' : Number(overview.classAverage)}
          suffix={overview.classAverage == null ? '' : '%'}
          tone="amber"
        />
        <StatCard
          label="Pass rate"
          value={overview.passRate == null ? '—' : Number(overview.passRate)}
          suffix={overview.passRate == null ? '' : '%'}
          tone="green"
        />
      </div>
      {overview.assessedCount === 0 ? (
        <Alert kind="info">No released results yet. Analytics fill in after you release an exam.</Alert>
      ) : (
        <div className="grid-2">
          <Card title="Class average per exam">
            <AreaTrend
              data={overview.trend.map((t) => ({ exam: t.title, avg: Number(t.average) }))}
              xKey="exam"
              series={[{ key: 'avg', label: 'Average' }]}
              unit="%"
            />
          </Card>
          <Card title="Students by score band">
            <BarCompare
              data={overview.distribution.map((d) => ({ band: d.band, students: d.count }))}
              xKey="band"
              series={[{ key: 'students', label: 'Students' }]}
            />
          </Card>
        </div>
      )}
    </>
  )
}
