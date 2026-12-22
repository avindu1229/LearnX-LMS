import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { Alert, Button, Spinner, TextField } from '../../../components/ui'
import { errorMessage, useApi } from '../../../lib/useApi'
import { identityApi } from '../api'
import { AuthShell } from '../components/AuthShell'
import { PasswordFields, passwordProblem } from '../components/PasswordFields'

/** Only reachable when the backend has Features:LecturerSelfRegistration = true. */
export function RegisterLecturerPage() {
  const navigate = useNavigate()
  const config = useApi(identityApi.config, [])
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    lecturerNumber: '',
    department: '',
    qualification: '',
  })
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm({ ...form, [key]: e.target.value })

  if (config.loading)
    return (
      <AuthShell title="Lecturer registration">
        <Spinner />
      </AuthShell>
    )
  if (!config.data?.lecturerSelfRegistration)
    return (
      <AuthShell title="Lecturer accounts">
        <Alert kind="info">
          Lecturer accounts are created by the administrator. Please contact the admin to get your sign-in
          details.
        </Alert>
        <p style={{ marginTop: '1rem' }}>
          <Link to="/login">Back to sign in</Link>
        </p>
      </AuthShell>
    )

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const problem = passwordProblem(password, confirm)
    if (problem) return setError(problem)
    setBusy(true)
    setError(null)
    try {
      const result = await identityApi.registerLecturer({ ...form, password })
      navigate('/login', { state: { message: result.message } })
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <AuthShell
      title="Register as a lecturer"
      subtitle="An administrator will review your application before you can sign in."
      wide
    >
      <form className="form" onSubmit={onSubmit}>
        {error ? <Alert>{error}</Alert> : null}
        <TextField
          label="Full name"
          name="fullName"
          required
          minLength={2}
          maxLength={100}
          value={form.fullName}
          onChange={set('fullName')}
        />
        <div className="form-row">
          <TextField
            label="Email"
            name="email"
            type="email"
            required
            maxLength={254}
            value={form.email}
            onChange={set('email')}
          />
          <TextField
            label="Lecturer ID"
            name="lecturerNumber"
            required
            minLength={3}
            maxLength={30}
            value={form.lecturerNumber}
            onChange={set('lecturerNumber')}
          />
        </div>
        <div className="form-row">
          <TextField
            label="Department"
            name="department"
            required
            maxLength={150}
            value={form.department}
            onChange={set('department')}
          />
          <TextField
            label="Qualification"
            name="qualification"
            maxLength={200}
            value={form.qualification}
            onChange={set('qualification')}
          />
        </div>
        <PasswordFields
          password={password}
          confirm={confirm}
          onPassword={setPassword}
          onConfirm={setConfirm}
        />
        <Button type="submit" className="btn-block" loading={busy}>
          Send application
        </Button>
        <div className="auth-links">
          <Link to="/login">Back to sign in</Link>
        </div>
      </form>
    </AuthShell>
  )
}
