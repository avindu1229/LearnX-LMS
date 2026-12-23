import { EyeOff, GraduationCap, Library, PencilRuler } from 'lucide-react'
import { StatCard } from '../../../components/StatCard'
import type { ApiState } from '../../../lib/useApi'
import type { CourseOverview } from '../api/courseAdminApi'

/** Four numbers about all courses. */
export function CourseTotals({ overview }: { overview: ApiState<CourseOverview> }) {
  if (!overview.data) return null
  const { published, draft, hidden, learners } = overview.data.totals
  return (
    <div className="stats">
      <StatCard label="Published courses" value={published} icon={Library} hint="Students can join these" />
      <StatCard
        label="Learners"
        value={learners}
        tone="green"
        icon={GraduationCap}
        hint="In one course or more"
      />
      <StatCard
        label="Drafts"
        value={draft}
        tone="amber"
        icon={PencilRuler}
        hint="Lecturers still work on these"
      />
      <StatCard label="Hidden" value={hidden} tone="red" icon={EyeOff} hint="Hidden by an admin" />
    </div>
  )
}
