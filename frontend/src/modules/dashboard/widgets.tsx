/**
 * System-level dashboard cards (owned by the group lead). Module cards live in each module's own folder.
 * Tiles marked `sample` show example numbers until the owning module provides a real API.
 */
import { Link } from 'react-router'
import { Bell, BookOpen, Clock, ClipboardCheck, Flame, GraduationCap, LogIn, PenLine, Trophy } from 'lucide-react'
import { AreaTrend, ProgressRing } from '../../components/charts'
import { sampleSignIns } from '../../components/sampleData'
import { Card, SampleTag, StatCard } from '../../components/ui'
import { useApi } from '../../lib/useApi'
import { coursesApi } from '../courses/api'
import { engagementApi } from '../engagement/api'

function useCounts() {
  const courses = useApi(coursesApi.mine, [])
  const notes = useApi(engagementApi.notifications, [])
  return { courses: courses.data?.length, unread: notes.data?.unread }
}

const dash = '—'

export function StudentKpis() {
  const { courses } = useCounts()
  return (
    <div className="stats">
      <StatCard label="Enrolled courses" value={courses ?? dash} icon={BookOpen}
        hint={courses === 0 ? <Link to="/student/register-courses">Find your first course →</Link> : undefined} />
      <StatCard label="Study hours this week" value={15} suffix=" h" icon={Clock} tone="sky" trend={12} spark={[1.5, 2.2, 1.1, 2.8, 2.1, 3.4, 2.6]} sample />
      <StatCard label="Study streak" value={6} suffix=" days" icon={Flame} tone="amber" spark={[1, 2, 2, 3, 4, 5, 6]} sample />
      <StatCard label="Average score" value={72} suffix="%" icon={Trophy} tone="green" trend={5} spark={[61, 64, 63, 68, 70, 72]} sample />
    </div>
  )
}

export function LecturerKpis() {
  const { courses, unread } = useCounts()
  return (
    <div className="stats">
      <StatCard label="Courses teaching" value={courses ?? dash} icon={BookOpen} />
      <StatCard label="Active students" value={184} icon={GraduationCap} tone="sky" trend={8} spark={[150, 158, 166, 171, 178, 184]} sample />
      <StatCard label="Answers to mark" value={28} icon={PenLine} tone="amber" sample />
      <StatCard label="Unread notifications" value={unread ?? dash} icon={Bell} tone="green" />
    </div>
  )
}

export function SignInsWidget() {
  return (
    <Card title="Sign-ins this week" icon={LogIn} actions={<SampleTag />}>
      <AreaTrend data={sampleSignIns} xKey="day" series={[{ key: 'students', label: 'Students' }, { key: 'lecturers', label: 'Lecturers' }]} />
    </Card>
  )
}

export function WeeklyGoalWidget() {
  return (
    <Card title="Weekly goal" icon={ClipboardCheck} actions={<SampleTag />}>
      <WeeklyGoal />
    </Card>
  )
}

function WeeklyGoal() {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '1.25rem', alignItems: 'center' }}>
      <ProgressRing value={68} label="done" />
      <div style={{ display: 'grid', gap: '0.75rem' }}>
        <Goal label="Study hours" done={11} total={15} />
        <Goal label="Lessons" done={7} total={10} />
        <Goal label="Practice quizzes" done={2} total={4} />
      </div>
    </div>
  )
}

function Goal({ label, done, total }: { label: string; done: number; total: number }) {
  return (
    <div style={{ display: 'grid', gap: '0.3rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
        <span>{label}</span><span className="muted">{done}/{total}</span>
      </div>
      <div className="progress"><span style={{ width: `${(done / total) * 100}%` }} /></div>
    </div>
  )
}
