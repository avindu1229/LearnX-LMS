import { Link } from 'react-router'
import { useCurrentUser } from '../../../app/AuthContext'
import { Alert } from '../../../components/Messages'

/** Reminds a lecturer to replace the password from the admin. It goes away after the change. */
export function TemporaryPasswordReminder() {
  const user = useCurrentUser()
  if (!user.hasTemporaryPassword) return null
  return (
    <Alert kind="info">
      You are using the password that the admin gave you.{' '}
      <Link to="/change-password">Choose your own password</Link>
    </Alert>
  )
}
