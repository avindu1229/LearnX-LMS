import { BookOpen, CheckCheck, GraduationCap, PenLine } from 'lucide-react'
import { Link } from 'react-router'
import { StatCard } from '../../../components/StatCard'
import { useApi } from '../../../lib/useApi'
import { dashboardApi } from '../api/dashboardApi'
import { kpiSkeleton } from './kpiSkeleton'

/** Four number tiles for the lecturer. */
export function LecturerKpis() {
  const state = useApi(dashboardApi.lecturer, [])
  if (!state.data) return state.error ? null : kpiSkeleton
  const k = state.data.kpis
  return (
    <div className="stats">
      <StatCard label="Courses teaching" value={k.courses} icon={BookOpen} />
      <StatCard
        label="Active students"
        value={k.activeStudents}
        icon={GraduationCap}
        tone="sky"
        hint={`${k.newStudentsWeek} joined this week`}
      />
      <StatCard
        label="Answers to mark"
        value={k.answersToMark}
        icon={PenLine}
        tone="amber"
        hint={<Link to="/lecturer/marking">{k.resultsToRelease} result(s) waiting to release →</Link>}
      />
      <StatCard
        label="Class average"
        value={k.classAverage === null ? '—' : Math.round(k.classAverage)}
        suffix="%"
        icon={CheckCheck}
        tone="green"
        hint={k.classAverage === null ? 'No released results yet' : 'Across released results'}
      />
    </div>
  )
}
