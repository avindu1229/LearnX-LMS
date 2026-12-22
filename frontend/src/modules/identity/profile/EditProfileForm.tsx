import type { FormEvent } from 'react'
import { Button } from '../../../components/Button'
import { TextField } from '../../../components/FormFields'
import { Alert } from '../../../components/Messages'
import type { Profile } from '../api/profileApi'
import { PhoneField } from '../shared/PhoneField'
import { LecturerProfileFields, type ProfileFields, StudentProfileFields } from './RoleProfileFields'

/** What EditProfileForm needs. */
type EditProfileFormProps = {
  onSubmit: (e: FormEvent) => Promise<void>
  message: string | null
  error: string | null
  form: ProfileFields
  change: (key: keyof ProfileFields) => (e: { target: { value: string } }) => void
  profile: Profile
  busy: boolean
}

/** The details that the person can change. */
export function EditProfileForm({
  onSubmit,
  message,
  error,
  form,
  change,
  profile,
  busy,
}: EditProfileFormProps) {
  return (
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
        onChange={change('fullName')}
      />
      {profile.role === 'admin' ? null : <PhoneField value={form.phone} onChange={change('phone')} />}
      {profile.role === 'student' ? <StudentProfileFields form={form} change={change} /> : null}
      {profile.role === 'lecturer' ? <LecturerProfileFields form={form} change={change} /> : null}
      <div className="form-actions">
        <Button type="submit" loading={busy}>
          Save changes
        </Button>
      </div>
    </form>
  )
}
