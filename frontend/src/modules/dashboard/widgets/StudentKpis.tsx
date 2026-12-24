import { Activity, BookOpen, Flame, Trophy } from 'lucide-react'
import { Link } from 'react-router'
import { StatCard } from '../../../components/StatCard'
import { useApi } from '../../../lib/useApi'
import { dashboardApi } from '../api/dashboardApi'
import { kpiSkeleton } from './kpiSkeleton'

/** Four number tiles for the student. */
export function StudentKpis() {
  const state = useApi(dashboardApi.student, [])
  if (!state.data) return state.error ? null : kpiSkeleton
  const { kpis, streak } = state.data
  const s = kpis.scoreSpark
  const trend = s.length >= 2 ? Math.round(s[s.length - 1] - s[s.length - 2]) : undefined
  return (
    <div className="stats">
      <StatCard
        label="Active courses"
        value={kpis.courses}
        icon={BookOpen}
        hint={
          kpis.courses === 0 ? (
            <Link to="/student/register-courses">Find your first course →</Link>
          ) : undefined
        }
      />
      <StatCard
        label="Learning activities this week"
        value={kpis.activitiesThisWeek}
        icon={Activity}
        tone="sky"
        spark={kpis.activitySpark}
      />
      <StatCard
        label="Study streak"
        value={streak.current}
        suffix=" days"
        icon={Flame}
        tone="amber"
        hint={`Best: ${streak.longest} days`}
      />
      <StatCard
        label="Average score"
        value={kpis.averageScore === null ? '—' : Math.round(kpis.averageScore)}
        suffix="%"
        icon={Trophy}
        tone="green"
        trend={trend}
        spark={s.length >= 2 ? s : undefined}
        hint={kpis.averageScore === null ? 'No released results yet' : undefined}
      />
    </div>
  )
}
