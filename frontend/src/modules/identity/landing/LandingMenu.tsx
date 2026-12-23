import { Link } from 'react-router'
import { Logo } from '../../../components/Logo'

/** The menu at the top. */
export function LandingMenu({ scrolled }: { scrolled: boolean }) {
  return (
    <div className={`lp-nav-wrap ${scrolled ? 'scrolled' : ''}`}>
      <nav className="lp-section lp-nav">
        <Link to="/" className="brand">
          <Logo />
        </Link>
        <div className="lp-links">
          <a href="#features">Features</a>
          <a href="#roles">For you</a>
          <a href="#how">How it works</a>
        </div>
        <div className="page-actions">
          <Link className="btn btn-ghost" to="/login">
            Sign in
          </Link>
          <Link className="btn btn-primary" to="/register">
            Get started
          </Link>
        </div>
      </nav>
    </div>
  )
}
