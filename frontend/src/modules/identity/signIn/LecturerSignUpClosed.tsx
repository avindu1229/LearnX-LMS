import { Link } from 'react-router'
import { Alert } from '../../../components/Messages'
import { AuthShell } from './AuthShell'

/** Shown when lecturers cannot apply by themselves (LECTURER_SELF_REGISTRATION=false in .env). */
export function LecturerSignUpClosed() {
  return (
    <AuthShell title="Lecturer accounts">
      <Alert kind="info">
        Lecturer accounts are created by the administrator. Please contact the admin to get your sign-in
        details.
      </Alert>
      <p style={{ marginTop: '1rem' }}>
        <Link to="/login">Back to sign in</Link>
      </p>
    </AuthShell>
  )
}
