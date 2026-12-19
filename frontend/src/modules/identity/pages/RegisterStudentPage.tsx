import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { Alert, Button, TextField } from '../../../components/ui'
import { errorMessage, useApi } from '../../../lib/useApi'
import { identityApi } from '../api'
import { AuthShell } from '../components/AuthShell'
import { PasswordFields, passwordProblem } from '../components/PasswordFields'

export function RegisterStudentPage() {
  const navigate = useNavigate()
  const config = useApi(identityApi.config, [])
  const [form, setForm] = useState({ fullName: '', email: '', studentNumber: '', institution: '' })
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value })

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const problem = passwordProblem(password, confirm)
    if (problem) return setError(problem)
    setBusy(true)
    setError(null)
    try {
      const result = await identityApi.registerStudent({ ...form, password })
      navigate('/login', { state: { message: result.message } })
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <AuthShell title="Create a student account" subtitle="It only takes a minute." wide>
      <form className="form" onSubmit={onSubmit}>
        {error ? <Alert>{error}</Alert> : null}
        <TextField label="Full name" name="fullName" required minLength={2} maxLength={100} value={form.fullName} onChange={set('fullName')} />
        <div className="form-row">
          <TextField label="Email" name="email" type="email" autoComplete="email" required maxLength={254} value={form.email} onChange={set('email')} />
          <TextField label="Student / registration number" name="studentNumber" required minLength={3} maxLength={30}
            value={form.studentNumber} onChange={set('studentNumber')} />
        </div>
        <TextField label="School / institution" name="institution" maxLength={150} value={form.institution} onChange={set('institution')} />
        <PasswordFields password={password} confirm={confirm} onPassword={setPassword} onConfirm={setConfirm} />
        <Button type="submit" className="btn-block" loading={busy}>Create account</Button>
        <div className="auth-links">
          <span>Already registered? <Link to="/login">Sign in</Link></span>
          {config.data?.lecturerSelfRegistration ? <Link to="/register/lecturer">Register as a lecturer</Link> : null}
        </div>
      </form>
    </AuthShell>
  )
}
