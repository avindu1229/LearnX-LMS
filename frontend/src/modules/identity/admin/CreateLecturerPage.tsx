import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { Alert, Button, Card, PageHeader, TextField } from '../../../components/ui'
import { errorMessage } from '../../../lib/useApi'
import { identityApi } from '../api'
import { PASSWORD_RULE } from '../components/PasswordFields'

/** A strong random password the admin can hand to the lecturer. */
function generatePassword(): string {
  const letters = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ'
  const digits = '23456789'
  const all = letters + digits
  const bytes = crypto.getRandomValues(new Uint32Array(12))
  const chars = Array.from(bytes, (b) => all[b % all.length])
  chars[0] = letters[bytes[0] % letters.length]
  chars[1] = digits[bytes[1] % digits.length]
  return chars.join('')
}

const empty = { fullName: '', email: '', lecturerNumber: '', department: '', qualification: '' }

export function CreateLecturerPage() {
  const [form, setForm] = useState(empty)
  const [temporaryPassword, setTemporaryPassword] = useState(generatePassword)
  const [created, setCreated] = useState<{
    id: number
    name: string
    email: string
    password: string
  } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm({ ...form, [key]: e.target.value })

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const lecturer = await identityApi.createLecturer({ ...form, temporaryPassword })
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
      {created ? (
        <Alert kind="success">
          <strong>Account created for {created.name}.</strong> Share these sign-in details privately (they are
          not shown again):
          <dl className="details" style={{ marginTop: '0.5rem' }}>
            <dt>Email</dt>
            <dd>{created.email}</dd>
            <dt>Temporary password</dt>
            <dd>
              <code>{created.password}</code>
            </dd>
          </dl>
          <p>
            <Link to={`/admin/users/${created.id}`}>View account</Link>
          </p>
        </Alert>
      ) : null}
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
          <div className="form-row">
            <TextField
              label="Temporary password"
              name="temporaryPassword"
              required
              maxLength={72}
              hint={PASSWORD_RULE}
              value={temporaryPassword}
              onChange={(e) => setTemporaryPassword(e.target.value)}
              autoComplete="off"
            />
            <div className="field" style={{ alignContent: 'start', paddingTop: '1.6rem' }}>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setTemporaryPassword(generatePassword())}
              >
                Generate new
              </Button>
            </div>
          </div>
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
