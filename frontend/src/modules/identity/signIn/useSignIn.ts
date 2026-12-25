import { type FormEvent, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { homePath, useAuth } from '../../../app/AuthContext'
import { errorMessage } from '../../../lib/useApi'

/** The logic of the sign-in form: send the details, then open the right page. */
export function useSignIn() {
  const { signIn, sessionEnded } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  // Another page can send a message, or the page to open after signing in.
  const state = location.state as { from?: string; message?: string } | null
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const user = await signIn(email, password)
      const nextPage = user.mustChangePassword ? '/change-password' : (state?.from ?? homePath(user.role))
      navigate(nextPage, { replace: true })
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return { email, setEmail, password, setPassword, message: state?.message, sessionEnded, error, busy, onSubmit }
}
