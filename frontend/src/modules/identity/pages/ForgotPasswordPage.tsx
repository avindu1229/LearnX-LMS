import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { Alert, Button, TextField } from '../../../components/ui'
import { errorMessage } from '../../../lib/useApi'
import { identityApi } from '../api'
import { AuthShell } from '../components/AuthShell'

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      setMessage((await identityApi.forgotPassword(email)).message)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell
      title="Forgot your password?"
      subtitle="Enter your email and we will send you a link to set a new one."
    >
      {message ? (
        <>
          <Alert kind="success">{message}</Alert>
          <p style={{ marginTop: '1rem' }}>
            <Link to="/login">Back to sign in</Link>
          </p>
        </>
      ) : (
        <form className="form" onSubmit={onSubmit}>
          {error ? <Alert>{error}</Alert> : null}
          <TextField
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={254}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Button type="submit" className="btn-block" loading={busy}>
            Send reset link
          </Button>
          <div className="auth-links">
            <Link to="/login">Back to sign in</Link>
          </div>
        </form>
      )}
    </AuthShell>
  )
}
