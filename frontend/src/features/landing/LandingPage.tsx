import { Link } from '../../shared/components/Link.tsx'
import { GlassCard } from '../../shared/components/ui.tsx'
import type { User } from '../../shared/types.ts'

const features = [
  { title: 'For students', text: 'Browse courses, request to join and follow your learning in one place.' },
  { title: 'For teachers', text: 'See your courses and students, and review who wants to join.' },
  { title: 'For administrators', text: 'Approve teachers and keep an eye on the whole platform.' },
]

export function LandingPage({ user }: { user: User | null }) {
  return (
    <div className="landing">
      <header className="topbar glass">
        <Link to="/" className="brand"><span className="logo">L</span> LearnX</Link>
        <nav>
          {user ? (
            <Link to={`/${user.role}`} className="btn">Go to dashboard</Link>
          ) : (
            <>
              <Link to="/login">Log in</Link>
              <Link to="/register" className="btn">Sign up</Link>
            </>
          )}
        </nav>
      </header>
      <main>
        <section className="hero">
          <span className="chip">Your next chapter starts here</span>
          <h1>A clearer path to your potential.</h1>
          <p>Your courses, your progress, and a little intelligence to help you go further.</p>
          <div className="actions">
            <Link to="/register" className="btn">Get started</Link>
            <Link to="/login" className="btn secondary">I have an account</Link>
          </div>
        </section>
        <section className="feature-grid">
          {features.map((f) => (
            <GlassCard key={f.title}>
              <h2>{f.title}</h2>
              <p className="muted">{f.text}</p>
            </GlassCard>
          ))}
        </section>
      </main>
      <footer className="foot-bar muted">© LearnX · A university software project</footer>
    </div>
  )
}
