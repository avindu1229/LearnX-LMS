import { type FormEvent, useState } from 'react'
import { Link } from 'react-router'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { TextField } from '../../../components/FormFields'
import { Alert } from '../../../components/Messages'
import { PageHeader } from '../../../components/PageHeader'
import { errorMessage } from '../../../lib/useApi'
import { usersApi } from '../api/usersApi'
import { type CreatedAccount, CreatedNotice } from './CreatedNotice'
import {
  DepartmentAndQualification,
  EmailAndNumber,
  empty,
  type LecturerFields,
} from './CreateLecturerFields'
import { generatePassword, TemporaryPassword } from './TemporaryPassword'

/** For the admin: make an account for a lecturer. */
export function CreateLecturerPage() {
  const [form, setForm] = useState<LecturerFields>(empty)
  const [temporaryPassword, setTemporaryPassword] = useState(generatePassword)
  const [created, setCreated] = useState<CreatedAccount | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const set = (key: keyof LecturerFields) => (e: { target: { value: string } }) =>
    setForm({ ...form, [key]: e.target.value })

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const lecturer = await usersApi.createLecturer({ ...form, temporaryPassword })
      setCreated({
        id: lecturer.id,
        name: lecturer.fullName,
        email: lecturer.email,
        password: temporaryPassword,
      })
      setForm(empty)
      setTemporaryPassword(generatePassword())
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Create lecturer account"
        subtitle="Give the lecturer their email and temporary password. They must change it when they first sign in."
        actions={
          <Link className="btn btn-secondary" to="/admin/users">
            ← All users
          </Link>
        }
      />
      {created ? <CreatedNotice created={created} /> : null}
      <Card>
        <form className="form" onSubmit={onSubmit} style={{ maxWidth: 720 }}>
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
          <EmailAndNumber form={form} change={set} />
          <DepartmentAndQualification form={form} change={set} />
          <TemporaryPassword
            temporaryPassword={temporaryPassword}
            setTemporaryPassword={setTemporaryPassword}
          />
          <div className="form-actions">
            <Button type="submit" loading={busy}>
              Create lecturer
            </Button>
          </div>
        </form>
      </Card>
    </>
  )
}
