import { LogIn } from 'lucide-react'
import { type FormEvent, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { homePath, useAuth } from '../../../app/AuthContext'
import { Button } from '../../../components/Button'
import { TextField } from '../../../components/FormFields'
import { Alert } from '../../../components/Messages'
import { errorMessage } from '../../../lib/useApi'
import { AuthShell } from './AuthShell'
import { PasswordInput } from './PasswordInput'

/** Good morning, afternoon or evening. */
function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

/** The sign-in page. */
export function LoginPage() {
  const { signIn, sessionEnded } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const state = location.state as { from?: string; message?: string } | null
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const user = await signIn(email, password)
      navigate(user.mustChangePassword ? '/change-password' : (state?.from ?? homePath(user.role)), {
        replace: true,
      })
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <AuthShell
      title={`${greeting()} 👋`}
      subtitle="Sign in to continue your learning journey."
      topLink={
        <>
          New to LearnX? <Link to="/register">Create an account</Link>
        </>
      }
    >
      <form className="form" onSubmit={onSubmit}>
        {state?.message ? <Alert kind="success">{state.message}</Alert> : null}
        {sessionEnded && !state?.message ? (
          <Alert kind="info">Your session has ended. Please sign in again.</Alert>
        ) : null}
        {error ? <Alert>{error}</Alert> : null}
        <TextField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          required
          maxLength={254}
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <PasswordInput
          showPassword={showPassword}
          password={password}
          setPassword={setPassword}
          setShowPassword={setShowPassword}
        />
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '-0.4rem' }}>
          <Link to="/forgot-password" style={{ fontSize: '0.88rem' }}>
            Forgot password?
          </Link>
        </div>
        <Button type="submit" className="btn-block" loading={busy}>
          {busy ? null : <LogIn size={17} />} Sign in
        </Button>
        <div className="or">New here?</div>
        <Link className="btn btn-secondary btn-block" to="/register">
          Create a free student account
        </Link>
      </form>
    </AuthShell>
  )
}
