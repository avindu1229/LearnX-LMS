import { Logo } from '../../../components/Logo'
import { Link } from 'react-router'

const features = [
  { title: 'Courses & AI tutor', text: 'Lessons, materials and an AI tutor that answers from your course content.' },
  { title: 'Online exams', text: 'Timed exams with automatic marking and clear results.' },
  { title: 'Smart study plan', text: 'Find weak topics and get “what should I study now?” suggestions.' },
  { title: 'Stay engaged', text: 'Notifications, announcements, badges and easy course registration.' },
]

export function LandingPage() {
  return (
    <div className="public">
      <div className="landing">
        <nav className="landing-nav">
          <span className="brand"><Logo /></span>
          <div className="page-actions">
            <Link className="btn btn-secondary" to="/login">Sign in</Link>
            <Link className="btn btn-primary" to="/register">Create account</Link>
          </div>
        </nav>
        <section className="hero">
          <h1>Learn smarter with LearnX</h1>
          <p className="muted">One place for courses, exams, progress tracking and support — for students, lecturers and administrators.</p>
          <div className="page-actions">
            <Link className="btn btn-primary" to="/register">Get started as a student</Link>
          </div>
        </section>
        <section className="features">
          {features.map((f) => (
            <div className="card" key={f.title}>
              <h2>{f.title}</h2>
              <p className="muted">{f.text}</p>
            </div>
          ))}
        </section>
      </div>
    </div>
  )
}
