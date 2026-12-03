import { Link } from '../components/Link.tsx'

const roles = [
  { title: 'Students', text: 'Create your own account and sign in to your student dashboard.' },
  { title: 'Teachers', text: 'Sign in with the account your administrator gives you.' },
  { title: 'Administrators', text: 'Create staff accounts and see everyone registered.' },
]

export function Landing() {
  return (
    <>
      <header className="topbar">
        <Link to="/" className="brand">LearnX</Link>
        <nav>
          <Link to="/login">Log in</Link>
          <Link to="/register" className="button">Sign up</Link>
        </nav>
      </header>
      <main>
        <section className="hero">
          <h1>Learning, organised in one place</h1>
          <p>LearnX is a learning management system for students, teachers and administrators.</p>
          <div className="actions">
            <Link to="/register" className="button">Get started</Link>
            <Link to="/login" className="button secondary">I have an account</Link>
          </div>
        </section>
        <section className="cards">
          {roles.map((role) => (
            <article className="panel" key={role.title}>
              <h2>{role.title}</h2>
              <p>{role.text}</p>
            </article>
          ))}
        </section>
      </main>
    </>
  )
}
