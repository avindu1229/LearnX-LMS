import { type FormEvent, useState } from 'react'
import { useNavigate } from 'react-router'
import { homePath, useAuth, useCurrentUser } from '../../../app/AuthContext'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { TextField } from '../../../components/FormFields'
import { Alert } from '../../../components/Messages'
import { PageHeader } from '../../../components/PageHeader'
import { errorMessage } from '../../../lib/useApi'
import { signInApi } from '../api/signInApi'
import { PasswordFields, passwordProblem } from '../shared/PasswordFields'

/** Change my password. */
export function ChangePasswordPage() {
  const user = useCurrentUser()
  const { refresh } = useAuth()
  const navigate = useNavigate()
  const [current, setCurrent] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)
  const forced = user.mustChangePassword

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const problem = passwordProblem(password, confirm)
    if (problem) return setError(problem)
    setBusy(true)
    setError(null)
    try {
      await signInApi.changePassword(current, password)
      await refresh()
      if (forced) navigate(homePath(user.role), { replace: true })
      setDone(true)
      setCurrent('')
      setPassword('')
      setConfirm('')
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PageHeader title="Change password" />
      <Card>
        <form className="form" onSubmit={onSubmit} style={{ maxWidth: 560 }}>
          {forced ? (
            <Alert kind="warning">
              You are using a temporary password from the administrator. Please choose your own password to
              continue.
            </Alert>
          ) : null}
          {done ? (
            <Alert kind="success">Password changed. You were signed out on your other devices.</Alert>
          ) : null}
          {error ? <Alert>{error}</Alert> : null}
          <TextField
            label={forced ? 'Temporary password' : 'Current password'}
            name="current-password"
            type="password"
            autoComplete="current-password"
            required
            maxLength={200}
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
          />
          <PasswordFields
            label="New password"
            password={password}
            confirm={confirm}
            onPassword={setPassword}
            onConfirm={setConfirm}
          />
          <div className="form-actions">
            <Button type="submit" loading={busy}>
              Change password
            </Button>
          </div>
        </form>
      </Card>
    </>
  )
}
