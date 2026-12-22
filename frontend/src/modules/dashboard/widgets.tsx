/**
 * System-level dashboard cards (owned by the group lead). Module cards live in each module's own folder.
 * All numbers are real and come from /api/dashboard/{role} (see ./api.ts and backend Modules/Dashboard).
 */
import { Link } from 'react-router'
import {
  Activity,
  BookOpen,
  CheckCheck,
  ClipboardCheck,
  Flame,
  GraduationCap,
  LogIn,
  PenLine,
  Trophy,
} from 'lucide-react'
import { AreaTrend, ProgressRing } from '../../components/charts'
import { Card, Loader, Skeleton, StatCard } from '../../components/ui'
import { useApi } from '../../lib/useApi'
import { dashboardApi } from './api'

const kpiSkeleton = (
  <div className="stats">
    {[0, 1, 2, 3].map((i) => (
      <Skeleton key={i} height={118} />
    ))}
  </div>
)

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

export function SignInsWidget() {
  const state = useApi(dashboardApi.admin, [])
  return (
    <Card title="Sign-ins in the last 7 days" icon={LogIn}>
      <Loader state={state}>
        {(d) => (
          <AreaTrend
            data={d.signIns}
            xKey="day"
            series={[
              { key: 'students', label: 'Students' },
              { key: 'lecturers', label: 'Lecturers' },
              { key: 'admins', label: 'Admins' },
            ]}
          />
        )}
      </Loader>
    </Card>
  )
}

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
