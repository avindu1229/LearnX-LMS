import { type FormEvent, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Button } from '../../../components/Button'
import { Spinner } from '../../../components/Loader'
import { Alert } from '../../../components/Messages'
import { errorMessage, useApi } from '../../../lib/useApi'
import { signInApi } from '../api/signInApi'
import { PasswordFields, passwordProblem } from '../shared/PasswordFields'
import { AccountTypeChoice } from './AccountTypeChoice'
import { AuthShell } from './AuthShell'
import { LecturerContactFields } from './LecturerContactFields'
import { emptyLecturer, type LecturerFields } from './lecturerForm'
import { LecturerQualificationFields } from './LecturerQualificationFields'
import { LecturerSignUpClosed } from './LecturerSignUpClosed'
import { LecturerTeachingFields } from './LecturerTeachingFields'

/** Apply for a lecturer account. An admin checks the details before the account opens. */
export function RegisterLecturerPage() {
  const navigate = useNavigate()
  const config = useApi(signInApi.config, [])
  const [form, setForm] = useState<LecturerFields>(emptyLecturer)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const set = (key: keyof LecturerFields) => (e: { target: { value: string } }) =>
    setForm({ ...form, [key]: e.target.value })

  if (config.loading)
    return (
      <AuthShell title="Lecturer registration">
        <Spinner />
      </AuthShell>
    )
  if (!config.data?.lecturerSelfRegistration) return <LecturerSignUpClosed />

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const problem = passwordProblem(password, confirm)
    if (problem) return setError(problem)
    setBusy(true)
    setError(null)
    try {
      const result = await signInApi.registerLecturer({
        ...form,
        yearsExperience: Number(form.yearsExperience),
        password,
      })
      navigate('/login', { state: { message: result.message } })
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <AuthShell
      title="Apply as a lecturer"
      subtitle="An admin checks these details. We email you the answer, and then you can sign in."
      wide
    >
      <AccountTypeChoice selected="lecturer" />
      <form className="form" onSubmit={onSubmit}>
        {error ? <Alert>{error}</Alert> : null}
        <LecturerContactFields form={form} change={set} />
        <LecturerQualificationFields form={form} change={set} />
        <LecturerTeachingFields form={form} change={set} />
        <h2 className="form-part">4. Your password</h2>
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
