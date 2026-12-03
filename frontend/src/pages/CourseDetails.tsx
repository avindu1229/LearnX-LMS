import { Link } from '../components/Link.tsx'
import { courses, lkr } from '../data/courses.ts'

export function CourseDetails({ id }: { id: string }) {
  const c = courses.find((x) => x.id === id)
  if (!c) return <p className="panel">Course not found. <Link to="/courses">Back to courses</Link></p>

  return (
    <>
      <p className="muted"><Link to="/courses">Browse Courses</Link> / {c.title}</p>
      <h1>{c.title} Course Details</h1>
      <p className="muted">{c.subject} • {c.level} • {c.semester}</p>
      <div className={`banner-tone big ${c.tone}`}><small>Faculty of {c.subject}</small><strong>{c.title}</strong></div>

      <div className="split">
        <div className="stack">
          <section className="panel">
            <h2>Understand the world through {c.title}</h2>
            <p className="muted">{c.summary}</p>
            <h3>What you'll learn</h3>
            <ul className="ticks">{c.learn.map((l) => <li key={l}>{l}</li>)}</ul>
          </section>
          <section className="panel">
            <h2>Course curriculum</h2>
            {c.curriculum.map((m) => (
              <div className="item" key={m.name}>
                <div><strong>{m.name}</strong><small>{m.lessons} lessons • {m.note}</small></div>
              </div>
            ))}
          </section>
        </div>
        <aside className="panel buy">
          <small className="muted">Start learning with LearnX</small>
          <strong className="price">{lkr(c.price)}</strong>
          <button className="button wide" disabled>Enrolment coming soon</button>
          <dl>
            <dt>Lecturer</dt><dd>{c.lecturer}</dd>
            <dt>Duration</dt><dd>{c.weeks} weeks</dd>
            <dt>Topics</dt><dd>{c.topics}</dd>
          </dl>
        </aside>
      </div>
    </>
  )
}
