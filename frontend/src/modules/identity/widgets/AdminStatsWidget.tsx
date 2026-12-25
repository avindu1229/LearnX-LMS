import { AlertTriangle, BookOpen, GraduationCap, LogIn, UserCheck, Users } from 'lucide-react'
import { Loader, Skeleton } from '../../../components/Loader'
import { StatCard } from '../../../components/StatCard'
import { useApi } from '../../../lib/useApi'
import { usersApi } from '../api/usersApi'

/** Dashboard card: how many users and courses there are. */
export function AdminStatsWidget() {
  const state = useApi(usersApi.stats, [])
  if (state.loading && !state.data) {
    return (
      <div className="stats">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} height={118} style={{ borderRadius: 16 }} />
        ))}
      </div>
    )
  }
  return (
    <Loader state={state}>
      {(s) => (
        <div className="stats">
          <StatCard label="Students" value={s.students} icon={GraduationCap} />
          <StatCard label="Lecturers" value={s.lecturers} icon={Users} tone="sky" />
          <StatCard label="Courses" value={s.courses} icon={BookOpen} tone="green" />
          <StatCard label="Sign-ins today" value={s.loginsToday} icon={LogIn} tone="green" />
          <StatCard label="Pending lecturers" value={s.pendingLecturers} icon={UserCheck} tone="amber" />
          <StatCard
            label="Suspended / deactivated"
            value={s.suspended + s.deactivated}
            icon={AlertTriangle}
            tone="red"
          />
        </div>
      )}
    </Loader>
  )
}
