import type { User } from '../api.ts'
import { Link } from '../components/Link.tsx'
import { courses } from '../data/courses.ts'

const greeting = () => {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}

const stats = [
  { label: 'Active courses', value: '03' },
  { label: 'Overall performance', value: '74%' },
  { label: 'Exam readiness', value: '72%' },
  { label: 'Study streak', value: '7 days' },
]
const progress: Record<string, number> = { physics: 62, mathematics: 35, chemistry: 0 }
const assessments = [
  { title: 'Physics Quiz • Electricity', meta: '20 questions • 30 minutes', due: '28 Oct, 10:00' },
  { title: 'Mathematics • Calculus Test', meta: '15 questions • 45 minutes', due: '25 Oct, 09:00' },
]
const announcements = [
  { title: 'Electricity revision notes are ready', meta: 'Physics • Dr. Nimal Perera' },
  { title: 'Physics Quiz starts tomorrow', meta: 'Assessment reminder' },
]

export function StudentHome({ user }: { user: User }) {
  const first = user.fullName.split(' ')[0]
  return (
    <>
      <div className="page-head">
        <div>
          <h1>{greeting()}, {first}</h1>
          <p className="muted">Here's what's happening with your learning.</p>
        </div>
        <Link to="/courses" className="button">Browse courses</Link>
      </div>
      <p className="sample-note">Courses, scores and dates on this page are sample data until course management is built.</p>

      <div className="stats">
        {stats.map((s) => (
          <div className="panel stat" key={s.label}><small>{s.label}</small><strong>{s.value}</strong></div>
        ))}
      </div>

      <h2 className="section">Continue learning</h2>
      <div className="split">
        <div className="course-row">
          {courses.slice(0, 2).map((c) => (
            <article className="panel course" key={c.id}>
              <div className={`banner-tone ${c.tone}`}><small>Faculty of {c.subject}</small><strong>{c.title}</strong></div>
              <p><strong>{c.title} • {c.level}</strong><br /><small className="muted">{c.lecturer}</small></p>
              <div className="bar"><span style={{ width: `${progress[c.id]}%` }} /></div>
              <small className="muted">Course progress {progress[c.id]}%</small>
              <Link to={`/courses/${c.id}`} className="button secondary wide">Continue learning</Link>
            </article>
          ))}
        </div>
        <aside className="panel focus">
          <small className="tag">High priority</small>
          <h3>Make Electricity your next move.</h3>
          <p className="muted">A little focused revision now can make a big difference in your next assessment.</p>
          <Link to="/courses/physics" className="button wide">See recommended focus</Link>
        </aside>
      </div>

      <div className="split two">
        <section className="panel">
          <h2>Upcoming assessments</h2>
          {assessments.map((a) => (
            <div className="item" key={a.title}><div><strong>{a.title}</strong><small>{a.meta}</small></div><span className="badge">{a.due}</span></div>
          ))}
        </section>
        <section className="panel">
          <h2>Recent announcements</h2>
          {announcements.map((a) => (
            <div className="item" key={a.title}><div><strong>{a.title}</strong><small>{a.meta}</small></div></div>
          ))}
        </section>
      </div>
    </>
  )
}
