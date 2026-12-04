import { useState, type FormEvent } from 'react'
import { Link } from '../../shared/components/Link.tsx'
import { Notice } from '../../shared/components/ui.tsx'
import type { User } from '../../shared/types.ts'
import { authApi } from './authApi.ts'

function Brand() {
  return (
    <section className="auth-brand">
      <Link to="/" className="brand light"><span className="logo">L</span> LearnX</Link>
      <div>
        <span className="chip">Your next chapter starts here</span>
        <h2>A clearer path to your potential.</h2>
        <p>Your courses, your progress, and a little intelligence to help you go further.</p>
        <div className="glass-dark mini">
          <small>Your learning, connected.</small>
          <strong>Build Your Future</strong>
        </div>
      </div>
      <small className="foot">Built for focused learning. Designed around you.</small>
    </section>
  )
}

function PasswordInput({ name, label, autoComplete, minLength }: { name: string; label: string; autoComplete: string; minLength?: number }) {
  const [show, setShow] = useState(false)
  return (
    <label className="field">
      <span>{label}</span>
      <span className="pw">
        <input required name={name} type={show ? 'text' : 'password'} minLength={minLength} maxLength={128} autoComplete={autoComplete} />
        <button type="button" className="link-btn" onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button>
      </span>
    </label>
  )
}

export function LoginPage({ onSignedIn }: { onSignedIn: (user: User) => void }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    try {
      onSignedIn(await authApi.login(String(data.get('email')), String(data.get('password'))))
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }

  return (
    <div className="auth-split">
      <Brand />
      <section className="auth-form">
        <form className="glass" onSubmit={submit}>
          <div className="auth-head"><Link to="/">← Back to LearnX</Link></div>
          <h1>Welcome back.</h1>
          <p className="muted">Sign in to your workspace and pick up where you left off.</p>
          <label className="field"><span>Email address</span>
            <input required name="email" type="email" maxLength={254} autoComplete="email" /></label>
          <PasswordInput name="password" label="Password" autoComplete="current-password" />
          {error && <Notice kind="error">{error}</Notice>}
          <button className="btn danger wide" disabled={busy}>Sign in</button>
          <p className="muted center">New here? <Link to="/register">Create an account</Link></p>
        </form>
      </section>
    </div>
  )
}

export function RegisterPage({ onSignedIn }: { onSignedIn: (user: User) => void }) {
  const [role, setRole] = useState<'student' | 'teacher'>('student')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const value = (name: string) => String(data.get(name) ?? '')
    if (value('password') !== value('confirm')) {
      setError('The passwords do not match.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const result = await authApi.register({
        fullName: value('fullName'),
        email: value('email'),
        password: value('password'),
        role,
        subject: role === 'teacher' ? value('subject') : undefined,
        qualification: role === 'teacher' ? value('qualification') : undefined,
      })
      if ('id' in result) onSignedIn(result)
      else setSent(result.message)
    } catch (e) {
      setError((e as Error).message)
    }
    setBusy(false)
  }

  if (sent) {
    return (
      <div className="auth-split">
        <Brand />
        <section className="auth-form">
          <div className="glass form-card">
            <h1>Thank you</h1>
            <Notice kind="success">{sent}</Notice>
            <Link to="/login" className="btn wide">Go to sign in</Link>
          </div>
        </section>
      </div>
    )
  }

  return (
    <div className="auth-split">
      <Brand />
      <section className="auth-form">
        <form className="glass" onSubmit={submit}>
          <div className="auth-head"><Link to="/">← Back to LearnX</Link></div>
          <h1>Create your account</h1>
          <div className="segmented" role="group" aria-label="Account type">
            <button type="button" className={role === 'student' ? 'on' : ''} onClick={() => setRole('student')}>I'm a student</button>
            <button type="button" className={role === 'teacher' ? 'on' : ''} onClick={() => setRole('teacher')}>I'm a teacher</button>
          </div>
          <label className="field"><span>Full name</span>
            <input required name="fullName" maxLength={100} autoComplete="name" /></label>
          <label className="field"><span>Email address</span>
            <input required name="email" type="email" maxLength={254} autoComplete="email" /></label>
          {role === 'teacher' && (
            <>
              <label className="field"><span>Subject you teach</span>
                <input required name="subject" maxLength={100} /></label>
              <label className="field"><span>Qualification</span>
                <input required name="qualification" maxLength={200} /></label>
              <p className="muted small">An administrator reviews teacher accounts before they can sign in.</p>
            </>
          )}
          <PasswordInput name="password" label="Password (8+ characters)" autoComplete="new-password" minLength={8} />
          <PasswordInput name="confirm" label="Confirm password" autoComplete="new-password" />
          {error && <Notice kind="error">{error}</Notice>}
          <button className="btn danger wide" disabled={busy}>{role === 'teacher' ? 'Request teacher account' : 'Create account'}</button>
          <p className="muted center">Already registered? <Link to="/login">Sign in</Link></p>
        </form>
      </section>
    </div>
  )
}
