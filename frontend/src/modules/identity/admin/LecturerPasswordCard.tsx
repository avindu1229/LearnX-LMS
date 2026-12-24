import { KeyRound } from 'lucide-react'
import { type FormEvent, useState } from 'react'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { Alert } from '../../../components/Messages'
import { errorMessage } from '../../../lib/useApi'
import type { Profile } from '../api/profileApi'
import { usersApi } from '../api/usersApi'
import { SignInDetails } from './SignInDetails'
import { generatePassword, TemporaryPassword } from './TemporaryPassword'

/** For the admin: give a lecturer who cannot sign in a new temporary password. */
export function LecturerPasswordCard({ lecturer, onChanged }: { lecturer: Profile; onChanged: () => void }) {
  const [temporaryPassword, setTemporaryPassword] = useState(generatePassword)
  const [saved, setSaved] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    setSaved(null)
    try {
      await usersApi.setTemporaryPassword(lecturer.id, temporaryPassword)
      setSaved(temporaryPassword)
      setTemporaryPassword(generatePassword())
      onChanged()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card title="Sign-in help">
      <form className="form" onSubmit={onSubmit} style={{ maxWidth: 720 }}>
        <p className="muted">
          Use this when the lecturer forgot the password or is locked out. It removes the lock and signs out all
          devices. The lecturer can sign in with the new password and change it later.
        </p>
        {error ? <Alert>{error}</Alert> : null}
        {saved ? <SavedNotice email={lecturer.email} password={saved} /> : null}
        <TemporaryPassword
          temporaryPassword={temporaryPassword}
          setTemporaryPassword={setTemporaryPassword}
        />
        <div className="form-actions" style={{ justifyContent: 'flex-start' }}>
          <Button type="submit" loading={busy}>
            {busy ? null : <KeyRound size={17} />} Set temporary password
          </Button>
        </div>
      </form>
    </Card>
  )
}

/** Shows the new sign-in details once, so the admin can pass them on. */
function SavedNotice({ email, password }: { email: string; password: string }) {
  return (
    <Alert kind="success">
      <strong>Temporary password saved.</strong> Share these sign-in details privately (they are not shown
      again):
      <SignInDetails key={password} email={email} password={password} />
    </Alert>
  )
}
