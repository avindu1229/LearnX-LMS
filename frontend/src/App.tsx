import { useEffect, useState } from 'react'
import { api, ApiError, type User } from './api.ts'
import { AuthForm } from './pages/AuthForm.tsx'
import { Dashboard } from './pages/Dashboard.tsx'
import { Landing } from './pages/Landing.tsx'
import { navigate, usePath } from './router.ts'

function App() {
  const path = usePath()
  // undefined = still checking, null = signed out
  const [user, setUser] = useState<User | null | undefined>(undefined)
  const [error, setError] = useState('')

  useEffect(() => {
    api.me()
      .then(setUser)
      .catch((e: ApiError) => {
        setUser(null)
        if (e.status !== 401) setError(e.message)
      })
  }, [])

  const isAuthPage = path === '/login' || path === '/register'
  const isAppPage = path === '/dashboard' || path === '/courses' || path.startsWith('/courses/')
  const redirect =
    user === null && isAppPage ? '/login' : user && isAuthPage ? '/dashboard' : null

  useEffect(() => {
    if (redirect) navigate(redirect, true)
  }, [redirect])

  function signedIn(next: User) {
    setError('')
    setUser(next)
    navigate('/dashboard')
  }

  async function logout() {
    try {
      await api.logout()
      setUser(null)
      navigate('/')
    } catch (e) {
      setError((e as Error).message)
    }
  }

  function page() {
    if (path === '/') return <Landing />
    if (user === undefined || redirect) return <p className="status">Loading…</p>
    if (isAuthPage) {
      return <AuthForm key={path} mode={path === '/login' ? 'login' : 'register'} onSignedIn={signedIn} />
    }
    if (isAppPage && user) return <Dashboard user={user} path={path} onLogout={logout} />
    return <p className="status">Page not found. <a href="/">Go home</a></p>
  }

  return (
    <>
      {error && <p className="banner" role="alert">{error}</p>}
      {page()}
    </>
  )
}

export default App
