import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { homePath, useAuth } from '../../../app/AuthContext'
import { Alert, Button, TextField } from '../../../components/ui'
import { errorMessage } from '../../../lib/useApi'
import { AuthShell } from '../components/AuthShell'

export function LoginPage() {
  const { signIn, sessionEnded } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const state = location.state as { from?: string; message?: string } | null
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const user = await signIn(email, password)
      navigate(user.mustChangePassword ? '/change-password' : state?.from ?? homePath(user.role), { replace: true })
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <AuthShell title="Sign in" subtitle="Welcome back! Sign in to continue.">
      <form className="form" onSubmit={onSubmit}>
        {state?.message ? <Alert kind="success">{state.message}</Alert> : null}
        {sessionEnded && !state?.message ? <Alert kind="info">Your session has ended. Please sign in again.</Alert> : null}
        {error ? <Alert>{error}</Alert> : null}
        <TextField label="Email" name="email" type="email" autoComplete="email" required maxLength={254}
          value={email} onChange={(e) => setEmail(e.target.value)} />
        <TextField label="Password" name="password" type="password" autoComplete="current-password" required maxLength={200}
          value={password} onChange={(e) => setPassword(e.target.value)} />
        <Button type="submit" className="btn-block" loading={busy}>Sign in</Button>
        <div className="auth-links">
          <Link to="/forgot-password">Forgot password?</Link>
          <Link to="/register">Create a student account</Link>
        </div>
      </form>
    </AuthShell>
  )
}
