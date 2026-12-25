import { ClipboardCheck } from 'lucide-react'
import { Card } from '../../../components/Card'
import { ProgressRing } from '../../../components/charts/ProgressRing'
import { Loader } from '../../../components/Loader'
import { useApi } from '../../../lib/useApi'
import { dashboardApi } from '../api/dashboardApi'

/** Dashboard card: my goals for this week. */
export function WeeklyGoalWidget() {
  const state = useApi(dashboardApi.student, [])
  return (
    <Card title="Weekly goal" icon={ClipboardCheck}>
      <Loader state={state}>
        {(d) => {
          const g = d.weeklyGoal
          const parts = [g.lessons, g.practice, g.flashcards, g.studyDays]
          const pct = Math.round(
            (parts.reduce((a, p) => a + Math.min(p.done, p.target) / p.target, 0) / parts.length) * 100,
          )
          return (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'auto 1fr',
                gap: '1.25rem',
                alignItems: 'center',
              }}
            >
              <ProgressRing value={pct} label="done" />
              <div style={{ display: 'grid', gap: '0.75rem' }}>
                <Goal label="Lessons finished" {...g.lessons} />
                <Goal label="Practice sets" {...g.practice} />
                <Goal label="Flashcard reviews" {...g.flashcards} />
                <Goal label="Days you studied" {...g.studyDays} />
              </div>
            </div>
          )
        }}
      </Loader>
    </Card>
  )
}

/** One goal with a bar. */
function Goal({ label, done, target }: { label: string; done: number; target: number }) {
  return (
    <div style={{ display: 'grid', gap: '0.3rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
        <span>{label}</span>
        <span className="muted">
          {Math.min(done, target)}/{target}
        </span>
      </div>
      <div className="progress">
        <span style={{ width: `${Math.min(100, (done / target) * 100)}%` }} />
      </div>
    </div>
  )
}
