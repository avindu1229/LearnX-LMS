import { type FormEvent, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Button } from '../../../components/Button'
import { TextField } from '../../../components/FormFields'
import { Alert } from '../../../components/Messages'
import { errorMessage, useApi } from '../../../lib/useApi'
import { signInApi } from '../api/signInApi'
import { PasswordFields, passwordProblem } from '../shared/PasswordFields'
import { AccountTypeChoice } from './AccountTypeChoice'
import { AuthShell } from './AuthShell'
import { StudentDetails, type StudentFields, StudentIdNote } from './StudentDetails'

/** Sign up as a student. */
export function RegisterStudentPage() {
  const navigate = useNavigate()
  const config = useApi(signInApi.config, [])
  const [form, setForm] = useState<StudentFields>({
    fullName: '',
    email: '',
    phone: '',
    institution: '',
    preferredLanguage: 'EN',
  })
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const set = (key: keyof StudentFields) => (e: { target: { value: string } }) =>
    setForm({ ...form, [key]: e.target.value })

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const problem = passwordProblem(password, confirm)
    if (problem) return setError(problem)
    setBusy(true)
    setError(null)
    try {
      const result = await signInApi.registerStudent({ ...form, password })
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
      {config.data?.lecturerSelfRegistration ? <AccountTypeChoice selected="student" /> : null}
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
        <StudentDetails form={form} change={set} />
        <PasswordFields
          password={password}
          confirm={confirm}
          onPassword={setPassword}
          onConfirm={setConfirm}
        />
        <StudentIdNote />
        <Button type="submit" className="btn-block" loading={busy}>
          Create account
        </Button>
        <div className="auth-links">
          <span>
            Already registered? <Link to="/login">Sign in</Link>
          </span>
        </div>
      </form>
    </AuthShell>
  )
}
