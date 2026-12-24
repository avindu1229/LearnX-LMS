import { Link } from 'react-router'
import { AuthShell } from './AuthShell'
import { SignInForm } from './SignInForm'

/** Good morning, afternoon or evening. */
function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

/** The sign-in page for everyone. The account decides which dashboard opens. */
export function LoginPage() {
  return (
    <AuthShell
      title={`${greeting()} 👋`}
      subtitle="Sign in with your email and password."
      topLink={
        <>
          New to LearnX? <Link to="/register">Create an account</Link>
        </>
      }
    >
      <SignInForm />
    </AuthShell>
  )
}
