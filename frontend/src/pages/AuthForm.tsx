import { useState, type FormEvent } from 'react'
import { api, type User } from '../api.ts'
import { Field } from '../components/Field.tsx'
import { Link } from '../components/Link.tsx'

export function AuthForm({ mode, onSignedIn }: { mode: 'login' | 'register'; onSignedIn: (user: User) => void }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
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

  return (
    <main className="auth">
      <Link to="/" className="brand">LearnX</Link>
      <form className="panel" onSubmit={onSubmit}>
        <h1>{isRegister ? 'Create a student account' : 'Log in'}</h1>
        {isRegister && <Field label="Full name" name="fullName" maxLength={100} autoComplete="name" />}
        <Field label="Email" name="email" type="email" maxLength={254} autoComplete="email" />
        <Field
          label="Password"
          name="password"
          type="password"
          minLength={isRegister ? 8 : undefined}
          maxLength={128}
          autoComplete={isRegister ? 'new-password' : 'current-password'}
        />
        {isRegister && <Field label="Confirm password" name="confirm" type="password" maxLength={128} autoComplete="new-password" />}
        {error && <p className="error" role="alert">{error}</p>}
        <button className="button" disabled={busy}>{isRegister ? 'Sign up' : 'Log in'}</button>
        <p className="muted">
          {isRegister ? 'Already have an account? ' : 'New student? '}
          <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Log in' : 'Sign up'}</Link>
        </p>
      </form>
    </main>
  )
}
