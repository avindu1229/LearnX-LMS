import { type FormEvent, useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../../../app/AuthContext'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { PageHeader } from '../../../components/PageHeader'
import { errorMessage, useApi } from '../../../lib/useApi'
import { type Profile, profileApi } from '../api/profileApi'
import { AccountDetails } from './AccountDetails'
import { EditProfileForm } from './EditProfileForm'
import type { ProfileFields } from './RoleProfileFields'
import { SecurityPanel } from './SecurityPanel'

/** My profile. */
export function ProfilePage() {
  const state = useApi(profileApi.profile, [])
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

/** My details, a form to change them, and the security part. */
function ProfileView({ profile, onSaved }: { profile: Profile; onSaved: (p: Profile) => void }) {
  const { refresh } = useAuth()
  const [form, setForm] = useState<ProfileFields>({
    fullName: profile.fullName,
    phone: profile.phone ?? '',
    institution: profile.institution ?? '',
    department: profile.department ?? '',
    qualification: profile.qualification ?? '',
    preferredLanguage: profile.preferredLanguage ?? 'EN',
  })
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const set = (key: keyof ProfileFields) => (e: { target: { value: string } }) =>
    setForm({ ...form, [key]: e.target.value })

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    setMessage(null)
    try {
      onSaved(await profileApi.updateProfile(form))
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
          <AccountDetails profile={profile} />
          <p className="muted" style={{ marginTop: '1rem' }}>
            Email, role and status can only be changed by an administrator.
          </p>
        </Card>
        <Card title="Edit details">
          <EditProfileForm
            onSubmit={onSubmit}
            message={message}
            error={error}
            form={form}
            change={set}
            profile={profile}
            busy={busy}
          />
        </Card>
      </div>
      <SecurityPanel />
    </>
  )
}
