import { LogIn } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Button } from '../../../components/Button'
import { TextField } from '../../../components/FormFields'
import { Alert } from '../../../components/Messages'
import { PasswordInput } from './PasswordInput'
import { useSignIn } from './useSignIn'

/** Email, password and the sign-in button. Students, lecturers and admins use the same form. */
export function SignInForm() {
  const { email, setEmail, password, setPassword, message, sessionEnded, error, busy, onSubmit } = useSignIn()
  const [showPassword, setShowPassword] = useState(false)

  return (
    <form className="form" onSubmit={onSubmit}>
      {message ? <Alert kind="success">{message}</Alert> : null}
      {sessionEnded && !message ? (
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
        Create a free account
      </Link>
    </form>
  )
}
