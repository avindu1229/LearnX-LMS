import { useState } from 'react'
import { Async, Badge, GlassCard, Notice, PageHeader, StatusBadge, money } from '../../shared/components/ui.tsx'
import { useAsync } from '../../shared/useAsync.ts'
import { studentApi, type StudentCourse } from './studentApi.ts'

export function AvailableCourses() {
  const courses = useAsync(studentApi.courses)
  const [query, setQuery] = useState('')
  const [busy, setBusy] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function enrol(course: StudentCourse) {
    setBusy(course.id)
    setError('')
    setNotice('')
    try {
      const result = await studentApi.enrol(course.id)
      setNotice(`${course.title}: ${result.message}`)
      courses.reload()
    } catch (e) {
      setError((e as Error).message)
    }
    setBusy(null)
  }

  const matches = (c: StudentCourse) => `${c.title} ${c.teacherName} ${c.subject}`.toLowerCase().includes(query.trim().toLowerCase())

  return (
    <>
      <PageHeader title="Available courses" subtitle="Ask to join a course. Its teacher will review your request." />
      <label className="field">
        <span>Search courses</span>
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by course, subject or teacher" required={false} />
      </label>
      {error && <Notice kind="error">{error}</Notice>}
      {notice && <Notice kind="success">{notice}</Notice>}
      <Async state={courses}>
        {(all) => {
          const shown = all.filter(matches)
          if (all.length === 0) return <GlassCard><p className="muted">No courses have been published yet.</p></GlassCard>
          if (shown.length === 0) return <GlassCard><p className="muted">No courses match your search.</p></GlassCard>
          return (
            <div className="card-grid">
              {shown.map((c) => (
                <article className="glass course-card" key={c.id}>
                  <strong>{c.title}</strong>
                  <small className="muted">{c.subject} • {c.level} • {c.teacherName}</small>
                  <p className="muted small">{c.description}</p>
                  <strong>{money(c.price)}</strong>
                  {c.myStatus === 'approved' && <Badge tone="good">Enrolled</Badge>}
                  {c.myStatus === 'pending' && <StatusBadge status="pending" />}
                  {c.myStatus === 'rejected' && <StatusBadge status="rejected" />}
                  {c.myStatus === null && (
                    <button className="btn" disabled={busy === c.id} onClick={() => enrol(c)}>Request to join</button>
                  )}
                </article>
              ))}
            </div>
          )
        }}
      </Async>
    </>
  )
}
