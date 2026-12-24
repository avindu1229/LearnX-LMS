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
import { generatePassword, TemporaryPassword } from './TemporaryPassword'

/** For the super admin: make an account for another admin. */
export function CreateAdminPage() {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [temporaryPassword, setTemporaryPassword] = useState(generatePassword)
  const [created, setCreated] = useState<CreatedAccount | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const admin = await usersApi.createAdmin({ fullName, email, temporaryPassword })
      setCreated({ id: admin.id, name: admin.fullName, email: admin.email, password: temporaryPassword })
      setFullName('')
      setEmail('')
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
        title="Add admin"
        subtitle="Give the new admin their email and temporary password. They must change it when they first sign in."
        actions={
          <Link className="btn btn-secondary" to="/admin/users?role=admin">
            ← All admins
          </Link>
        }
      />
      {created ? <CreatedNotice created={created} /> : null}
      <Card>
        <form className="form" onSubmit={onSubmit} style={{ maxWidth: 720 }}>
          {error ? <Alert>{error}</Alert> : null}
          <div className="form-row">
            <TextField
              label="Full name"
              name="fullName"
              required
              minLength={2}
              maxLength={100}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
            <TextField
              label="Email"
              name="email"
              type="email"
              required
              maxLength={254}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <TemporaryPassword
            temporaryPassword={temporaryPassword}
            setTemporaryPassword={setTemporaryPassword}
          />
          <div className="form-actions">
            <Button type="submit" loading={busy}>
              Create admin
            </Button>
          </div>
        </form>
      </Card>
    </>
  )
}
