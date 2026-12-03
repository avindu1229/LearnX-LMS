import { useState } from 'react'
import { Link } from '../components/Link.tsx'
import { courses, lkr } from '../data/courses.ts'

export function Courses() {
  const [query, setQuery] = useState('')
  const [subject, setSubject] = useState('')
  const subjects = [...new Set(courses.map((c) => c.subject))]
  const shown = courses.filter(
    (c) =>
      (!subject || c.subject === subject) &&
      `${c.title} ${c.lecturer}`.toLowerCase().includes(query.trim().toLowerCase()),
  )

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Browse Courses</h1>
          <p className="muted">Find your next course. Build the skills you need to move forward.</p>
        </div>
      </div>
      <p className="sample-note">These are sample courses.</p>
      <div className="filters">
        <label className="field"><span>Search courses</span>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by course or lecturer" /></label>
        <label className="field"><span>Subject</span>
          <select value={subject} onChange={(e) => setSubject(e.target.value)}>
            <option value="">All subjects</option>
            {subjects.map((s) => <option key={s}>{s}</option>)}
          </select></label>
      </div>
      <p className="muted">{shown.length} {shown.length === 1 ? 'course' : 'courses'}</p>
      {shown.length === 0 && <p className="panel">No courses match your search.</p>}
      <div className="course-row three">
        {shown.map((c) => (
          <article className="panel course" key={c.id}>
            <div className={`banner-tone ${c.tone}`}><small>Faculty of {c.subject}</small><strong>{c.title}</strong></div>
            <small className="muted">{c.topics} topics</small>
            <p><strong>{c.title} • {c.level}</strong><br /><small className="muted">{c.lecturer}</small></p>
            <strong>{lkr(c.price)}</strong>
            <Link to={`/courses/${c.id}`} className="button secondary wide">View course</Link>
          </article>
        ))}
      </div>
    </>
  )
}
