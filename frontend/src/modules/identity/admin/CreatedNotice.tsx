import { Link } from 'react-router'
import { Alert } from '../../../components/Messages'
import { SignInDetails } from './SignInDetails'

/** The new account, shown once so the admin can write the password down. */
export type CreatedAccount = { id: number; name: string; email: string; password: string }

/** Shows the sign-in details once, after the account is made. */
export function CreatedNotice({ created }: { created: CreatedAccount }) {
  return (
    <Alert kind="success">
      <strong>Account created for {created.name}.</strong> Share these sign-in details privately (they are not
      shown again):
      <SignInDetails key={created.id} email={created.email} password={created.password} />
      <p>
        <Link to={`/admin/users/${created.id}`}>View account</Link>
      </p>
    </Alert>
  )
}
