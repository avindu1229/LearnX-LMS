import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../../../app/AuthContext'
import { Alert, Badge, Button, Card, Loader, PageHeader, TextField } from '../../../components/ui'
import { formatDate } from '../../../lib/format'
import { errorMessage, useApi } from '../../../lib/useApi'
import { identityApi, type Profile } from '../api'

export function ProfilePage() {
  const state = useApi(identityApi.profile, [])
  return (
    <>
      <PageHeader title="My profile" actions={<Link className="btn btn-secondary" to="/change-password">Change password</Link>} />
      <Loader state={state}>{(profile) => <ProfileView profile={profile} onSaved={state.setData} />}</Loader>
    </>
  )
}

function ProfileView({ profile, onSaved }: { profile: Profile; onSaved: (p: Profile) => void }) {
  const { refresh } = useAuth()
  const [form, setForm] = useState({
    fullName: profile.fullName,
    institution: profile.institution ?? '',
    department: profile.department ?? '',
    qualification: profile.qualification ?? '',
  })
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value })

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true); setError(null); setMessage(null)
    try {
      onSaved(await identityApi.updateProfile(form))
      await refresh()
      setMessage('Profile saved.')
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid-2">
      <Card title="Account">
        <dl className="details">
          <dt>Email</dt><dd>{profile.email}</dd>
          <dt>Role</dt><dd><Badge value={profile.role} /></dd>
          <dt>Status</dt><dd><Badge value={profile.status} /></dd>
          {profile.studentNumber ? <><dt>Student number</dt><dd>{profile.studentNumber}</dd></> : null}
          {profile.lecturerNumber ? <><dt>Lecturer ID</dt><dd>{profile.lecturerNumber}</dd></> : null}
          <dt>Member since</dt><dd>{formatDate(profile.createdAt)}</dd>
        </dl>
        <p className="muted" style={{ marginTop: '1rem' }}>Email, role and status can only be changed by an administrator.</p>
      </Card>
      <Card title="Edit details">
        <form className="form" onSubmit={onSubmit}>
          {message ? <Alert kind="success">{message}</Alert> : null}
          {error ? <Alert>{error}</Alert> : null}
          <TextField label="Full name" name="fullName" required minLength={2} maxLength={100} value={form.fullName} onChange={set('fullName')} />
          {profile.role === 'student' ? (
            <TextField label="School / institution" name="institution" maxLength={150} value={form.institution} onChange={set('institution')} />
          ) : null}
          {profile.role === 'lecturer' ? (
            <>
              <TextField label="Department" name="department" required maxLength={150} value={form.department} onChange={set('department')} />
              <TextField label="Qualification" name="qualification" maxLength={200} value={form.qualification} onChange={set('qualification')} />
            </>
          ) : null}
          <div className="form-actions"><Button type="submit" loading={busy}>Save changes</Button></div>
        </form>
      </Card>
    </div>
  )
}
