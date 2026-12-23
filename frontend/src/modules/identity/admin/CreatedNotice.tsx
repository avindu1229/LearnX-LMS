import { Link } from 'react-router'
import { Alert } from '../../../components/Messages'

/** The new account, shown once so the admin can write the password down. */
export type CreatedAccount = { id: number; name: string; email: string; password: string }

/** Shows the sign-in details once, after the account is made. */
export function CreatedNotice({ created }: { created: CreatedAccount }) {
  return (
    <Alert kind="success">
      <strong>Account created for {created.name}.</strong> Share these sign-in details privately (they are not
      shown again):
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
  )
}
