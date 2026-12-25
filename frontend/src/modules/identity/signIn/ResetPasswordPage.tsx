import { type FormEvent, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { Button } from '../../../components/Button'
import { Alert } from '../../../components/Messages'
import { errorMessage } from '../../../lib/useApi'
import { signInApi } from '../api/signInApi'
import { PasswordFields, passwordProblem } from '../shared/PasswordFields'
import { AuthShell } from './AuthShell'

/** Set a new password with the link from the email. */
export function ResetPasswordPage() {
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const problem = passwordProblem(password, confirm)
    if (problem) return setError(problem)
    setBusy(true)
    setError(null)
    try {
      const result = await signInApi.resetPassword(token, password)
      navigate('/login', { replace: true, state: { message: result.message } })
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  if (!token)
    return (
      <AuthShell title="Reset password">
        <Alert>
          This reset link is not valid. <Link to="/forgot-password">Ask for a new one.</Link>
        </Alert>
      </AuthShell>
    )

  return (
    <AuthShell title="Set a new password" wide>
      <form className="form" onSubmit={onSubmit}>
        {error ? <Alert>{error}</Alert> : null}
        <PasswordFields
          label="New password"
          password={password}
          confirm={confirm}
          onPassword={setPassword}
          onConfirm={setConfirm}
        />
        <Button type="submit" className="btn-block" loading={busy}>
          Save new password
        </Button>
      </form>
    </AuthShell>
  )
}
