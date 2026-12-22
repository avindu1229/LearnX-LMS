import { IdCard } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { Alert, Button, SelectField, TextField } from '../../../components/ui'
import { errorMessage, useApi } from '../../../lib/useApi'
import { identityApi } from '../api'
import { AuthShell } from '../components/AuthShell'
import { PasswordFields, passwordProblem } from '../components/PasswordFields'

export function RegisterStudentPage() {
  const navigate = useNavigate()
  const config = useApi(identityApi.config, [])
  const [form, setForm] = useState({ fullName: '', email: '', institution: '', preferredLanguage: 'EN' })
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm({ ...form, [key]: e.target.value })

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const problem = passwordProblem(password, confirm)
    if (problem) return setError(problem)
    setBusy(true)
    setError(null)
    try {
      const result = await identityApi.registerStudent({ ...form, password })
      navigate('/login', {
        state: {
          message: result.studentNumber
            ? `${result.message} Your student ID is ${result.studentNumber}.`
            : result.message,
        },
      })
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="Join LearnX free. It only takes a minute."
      wide
      topLink={
        <>
          Already have an account? <Link to="/login">Sign in</Link>
        </>
      }
    >
      <form className="form" onSubmit={onSubmit}>
        {error ? <Alert>{error}</Alert> : null}
        <TextField
          label="Full name"
          name="fullName"
          required
          minLength={2}
          maxLength={100}
          placeholder="e.g. Nethmi Perera"
          value={form.fullName}
          onChange={set('fullName')}
        />
        <div className="form-row">
          <TextField
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={254}
            placeholder="you@example.com"
            value={form.email}
            onChange={set('email')}
          />
          <TextField
            label="School / institution"
            name="institution"
            maxLength={150}
            value={form.institution}
            onChange={set('institution')}
          />
          <SelectField
            label="I want to learn in"
            name="preferredLanguage"
            value={form.preferredLanguage}
            onChange={set('preferredLanguage')}
          >
            <option value="EN">English</option>
            <option value="SI">සිංහල (Sinhala)</option>
            <option value="BI">Singlish (Sinhala + English)</option>
          </SelectField>
        </div>
        <PasswordFields
          password={password}
          confirm={confirm}
          onPassword={setPassword}
          onConfirm={setConfirm}
        />
        <div className="id-note">
          <IdCard size={18} />
          <span>
            Your <strong>student ID</strong> (like 001A) is created for you automatically. You will see it
            after sign-up and on your profile.
          </span>
        </div>
        <Button type="submit" className="btn-block" loading={busy}>
          Create account
        </Button>
        <div className="auth-links">
          <span>
            Already registered? <Link to="/login">Sign in</Link>
          </span>
          {config.data?.lecturerSelfRegistration ? (
            <Link to="/register/lecturer">Register as a lecturer</Link>
          ) : null}
        </div>
      </form>
    </AuthShell>
  )
}
