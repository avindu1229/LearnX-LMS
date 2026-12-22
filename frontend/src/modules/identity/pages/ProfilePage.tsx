import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../../../app/AuthContext'
import {
  Alert,
  Badge,
  Button,
  Card,
  Loader,
  PageHeader,
  SelectField,
  TextField,
} from '../../../components/ui'
import { formatDate, formatDateTime } from '../../../lib/format'
import { notify } from '../../../lib/notify'
import { errorMessage, useApi } from '../../../lib/useApi'
import { identityApi, type Profile } from '../api'

export function ProfilePage() {
  const state = useApi(identityApi.profile, [])
  return (
    <>
      <PageHeader
        title="My profile"
        actions={
          <Link className="btn btn-secondary" to="/change-password">
            Change password
          </Link>
        }
      />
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
    preferredLanguage: profile.preferredLanguage ?? 'EN',
  })
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm({ ...form, [key]: e.target.value })

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    setMessage(null)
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
    <>
      <div className="grid-2">
        <Card title="Account">
          <dl className="details">
            <dt>Email</dt>
            <dd>{profile.email}</dd>
            <dt>Role</dt>
            <dd>
              <Badge value={profile.role} />
            </dd>
            <dt>Status</dt>
            <dd>
              <Badge value={profile.status} />
            </dd>
            {profile.studentNumber ? (
              <>
                <dt>Student number</dt>
                <dd>{profile.studentNumber}</dd>
              </>
            ) : null}
            {profile.lecturerNumber ? (
              <>
                <dt>Lecturer ID</dt>
                <dd>{profile.lecturerNumber}</dd>
              </>
            ) : null}
            <dt>Member since</dt>
            <dd>{formatDate(profile.createdAt)}</dd>
          </dl>
          <p className="muted" style={{ marginTop: '1rem' }}>
            Email, role and status can only be changed by an administrator.
          </p>
        </Card>
        <Card title="Edit details">
          <form className="form" onSubmit={onSubmit}>
            {message ? <Alert kind="success">{message}</Alert> : null}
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
            {profile.role === 'student' ? (
              <>
                <TextField
                  label="School / institution"
                  name="institution"
                  maxLength={150}
                  value={form.institution}
                  onChange={set('institution')}
                />
                <SelectField
                  label="Learning language"
                  hint="The AI tutor, practice and flashcards use this language first."
                  value={form.preferredLanguage}
                  onChange={set('preferredLanguage')}
                >
                  <option value="EN">English</option>
                  <option value="SI">සිංහල (Sinhala)</option>
                  <option value="BI">Singlish (Sinhala + English)</option>
                </SelectField>
              </>
            ) : null}
            {profile.role === 'lecturer' ? (
              <>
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
              </>
            ) : null}
            <div className="form-actions">
              <Button type="submit" loading={busy}>
                Save changes
              </Button>
            </div>
          </form>
        </Card>
      </div>
      <SecurityPanel />
    </>
  )
}

/** Account security: last sign-in, failed tries, and devices that are signed in. */
function SecurityPanel() {
  const summary = useApi(identityApi.securitySummary, [])
  const sessions = useApi(identityApi.sessions, [])
  const [busy, setBusy] = useState(false)
  const others = (sessions.data ?? []).filter((s) => !s.isCurrent).length
  const signOutOthers = async () => {
    setBusy(true)
    try {
      await identityApi.signOutOthers()
      notify.success('Signed out of all other devices.')
      sessions.reload()
      summary.reload()
    } catch (e) {
      notify.error(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="grid-2" style={{ marginTop: '1.25rem' }}>
      <Card title="Security summary">
        <Loader state={summary}>
          {(s) => (
            <dl className="details">
              <dt>Previous sign-in</dt>
              <dd>
                {s.lastSignInAt
                  ? `${formatDateTime(s.lastSignInAt)}${s.lastSignInIp ? ` from ${s.lastSignInIp}` : ''}`
                  : 'This is your first sign-in'}
              </dd>
              <dt>Failed tries since then</dt>
              <dd>
                {s.failedSinceLastSignIn > 0 ? (
                  <Badge value="WARNING" label={`${s.failedSinceLastSignIn} failed`} />
                ) : (
                  'None'
                )}
              </dd>
              <dt>Signed-in devices</dt>
              <dd>{s.activeSessions}</dd>
              <dt>Password last changed</dt>
              <dd>{s.passwordChangedAt ? formatDate(s.passwordChangedAt) : 'Never changed'}</dd>
            </dl>
          )}
        </Loader>
        <p style={{ marginTop: '1rem' }}>
          <Link to="/activity">See all account activity</Link>
        </p>
      </Card>
      <Card
        title="Where you are signed in"
        actions={
          others > 0 ? (
            <Button variant="secondary" loading={busy} onClick={signOutOthers}>
              Sign out other devices
            </Button>
          ) : null
        }
      >
        <Loader state={sessions}>
          {(list) => (
            <ul className="list">
              {list.map((s, i) => (
                <li key={i}>
                  <span>
                    <strong>{s.device}</strong>
                    {s.isCurrent ? (
                      <>
                        {' '}
                        <Badge value="ACTIVE" label="This device" />
                      </>
                    ) : null}
                    <br />
                    <span className="muted small">
                      Since {formatDateTime(s.createdAt)}
                      {s.ipAddress ? ` · ${s.ipAddress}` : ''}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Loader>
      </Card>
    </div>
  )
}
