import { useState, type FormEvent } from 'react'
import { api, type User } from '../api.ts'
import { Link } from '../components/Link.tsx'

export function AuthForm({ mode, onSignedIn }: { mode: 'login' | 'register'; onSignedIn: (user: User) => void }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [show, setShow] = useState(false)
  const isRegister = mode === 'register'

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const value = (name: string) => String(data.get(name))

    if (isRegister && value('password') !== value('confirm')) {
      setError('The passwords do not match.')
      return
    }

    setBusy(true)
    setError('')
    try {
      const user = isRegister
        ? await api.register(value('fullName'), value('email'), value('password'))
        : await api.login(value('email'), value('password'))
      onSignedIn(user)
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }

  const type = show ? 'text' : 'password'

  return (
    <div className="auth-split">
      <section className="auth-brand">
        <Link to="/" className="brand light"><span className="logo">L</span> LearnX</Link>
        <div>
          <span className="chip">Your next chapter starts here</span>
          <h1>A clearer path to your potential.</h1>
          <p>Your courses, your progress, and a little intelligence to help you go further.</p>
          <div className="mini-card">
            <small>Your learning, connected.</small>
            <div className="mini-inner"><small>Join with us</small><strong>Build Your Future</strong></div>
          </div>
        </div>
        <small className="foot">Built for focused learning. Designed around you.</small>
      </section>

      <section className="auth-form">
        <form onSubmit={onSubmit}>
          <div className="auth-head">
            <Link to="/">← Back to LearnX</Link>
            <span className="tag">{isRegister ? 'Student sign-up' : 'Portal'}</span>
          </div>
          <h2>{isRegister ? 'Create your account' : 'Welcome back.'}</h2>
          <p className="muted">
            {isRegister ? 'Sign up as a student to start learning.' : 'Sign in to your workspace and pick up where you left off.'}
          </p>

          {isRegister && (
            <label className="field"><span>Full name</span>
              <input required name="fullName" maxLength={100} autoComplete="name" /></label>
          )}
          <label className="field"><span>Email address</span>
            <input required name="email" type="email" maxLength={254} autoComplete="email" /></label>
          <label className="field"><span>Password</span>
            <span className="pw">
              <input required name="password" type={type} maxLength={128}
                minLength={isRegister ? 8 : undefined} autoComplete={isRegister ? 'new-password' : 'current-password'} />
              <button type="button" className="link-btn" onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button>
            </span></label>
          {isRegister && (
            <label className="field"><span>Confirm password</span>
              <input required name="confirm" type={type} maxLength={128} autoComplete="new-password" /></label>
          )}

          {error && <p className="error" role="alert">{error}</p>}
          <button className="button danger wide" disabled={busy}>{isRegister ? 'Create account' : 'Sign in'}</button>
          <p className="muted center">
            {isRegister ? 'Already have an account? ' : 'New student? '}
            <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Log in' : 'Sign up'}</Link>
          </p>
        </form>
      </section>
    </div>
  )
}
