import { Link } from '../components/Link.tsx'

const features = [
  { title: 'For students', text: 'Browse courses, track your progress and see what to study next.' },
  { title: 'For teachers', text: 'Sign in with the account your administrator creates for you.' },
  { title: 'For administrators', text: 'Create staff accounts and see everyone registered.' },
]

export function Landing() {
  return (
    <>
      <header className="topbar">
        <Link to="/" className="brand"><span className="logo">L</span> LearnX</Link>
        <nav>
          <Link to="/login">Log in</Link>
          <Link to="/register" className="button">Sign up</Link>
        </nav>
      </header>
      <main>
        <section className="hero-navy">
          <span className="chip">Your next chapter starts here</span>
          <h1>A clearer path to your potential.</h1>
          <p>Your courses, your progress, and a little intelligence to help you go further.</p>
          <div className="actions">
            <Link to="/register" className="button light">Get started</Link>
            <Link to="/login" className="button ghost">I have an account</Link>
          </div>
        </section>
        <section className="cards">
          {features.map((f) => (
            <article className="panel" key={f.title}>
              <h2>{f.title}</h2>
              <p className="muted">{f.text}</p>
            </article>
          ))}
        </section>
      </main>
    </>
  )
}
