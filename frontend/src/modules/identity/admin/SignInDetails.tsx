import { Check, Copy } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../../components/Button'

/** The email and password that the admin gives to the new user, with a copy button. */
export function SignInDetails({ email, password }: { email: string; password: string }) {
  const [copied, setCopied] = useState(false)
  const signInPage = `${window.location.origin}/login`

  // Copies all three lines, ready to paste in a message.
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`Sign in: ${signInPage}\nEmail: ${email}\nPassword: ${password}`)
      setCopied(true)
    } catch {
      setCopied(false) // The browser said no. The details are still on the screen.
    }
  }

  return (
    <>
      <dl className="details" style={{ margin: '0.5rem 0' }}>
        <dt>Sign-in page</dt>
        <dd>{signInPage}</dd>
        <dt>Email</dt>
        <dd>{email}</dd>
        <dt>Password</dt>
        <dd>
          <code>{password}</code>
        </dd>
      </dl>
      <Button type="button" variant="secondary" onClick={copy}>
        {copied ? <Check size={17} /> : <Copy size={17} />} {copied ? 'Copied' : 'Copy sign-in details'}
      </Button>
    </>
  )
}
