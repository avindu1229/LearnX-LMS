import { useEffect, useState } from 'react'
import { AuthContext } from './AuthContext.tsx'
import { modules, roleHome } from './modules.ts'
import { Shell } from './Shell.tsx'
import { authApi } from '../features/auth/authApi.ts'
import { LoginPage, RegisterPage } from '../features/auth/AuthPages.tsx'
import { LandingPage } from '../features/landing/LandingPage.tsx'
import { ComingSoon } from '../shared/components/ComingSoon.tsx'
import { Link } from '../shared/components/Link.tsx'
import { ApiError } from '../shared/http.ts'
import { navigate, usePath } from '../shared/router.ts'
import type { Role, User } from '../shared/types.ts'

const roles = Object.keys(modules) as Role[]

function NotFound() {
  return <p className="status">Page not found. <Link to="/">Go home</Link></p>
}

function App() {
  const path = usePath()
  // undefined = still checking, null = signed out
  const [user, setUser] = useState<User | null | undefined>(undefined)
  const [error, setError] = useState('')

  useEffect(() => {
    authApi
      .me()
      .then(setUser)
      .catch((e: ApiError) => {
        setUser(null)
        if (e.status !== 401) setError(e.message)
      })
  }, [])

  const [, area, slug = ''] = path.split('/')
  const areaRole = roles.find((r) => r === area)
  const isAuthPage = path === '/login' || path === '/register'

  // Where this visitor should be instead, if the current address is not for them.
  let redirect: string | null = null
  if (user === null && (areaRole || path === '/dashboard')) redirect = '/login'
  else if (user && (isAuthPage || path === '/dashboard')) redirect = roleHome(user.role)
  else if (user && areaRole && areaRole !== user.role) redirect = roleHome(user.role)

  useEffect(() => {
    if (redirect) navigate(redirect, true)
  }, [redirect])

  function signedIn(next: User) {
    setError('')
    setUser(next)
    navigate(roleHome(next.role))
  }

  async function logout() {
    try {
      await authApi.logout()
      setUser(null)
      navigate('/')
    } catch (e) {
      setError((e as Error).message)
    }
  }

  function page() {
    if (path === '/') return <LandingPage user={user ?? null} />
    if (user === undefined || redirect) return <p className="status" role="status">Loading…</p>
    if (path === '/login') return <LoginPage onSignedIn={signedIn} />
    if (path === '/register') return <RegisterPage onSignedIn={signedIn} />
    if (user && areaRole) {
      const module = modules[areaRole]
      const item = module.nav.find((n) => n.slug === slug)
      if (!item) return <Shell module={module}><NotFound /></Shell>
      const Page = item.page
      return (
        <AuthContext.Provider value={{ user, logout }}>
          <Shell module={module}>
            {Page ? <Page /> : <ComingSoon title={item.label} description={item.description} backTo={module.base} />}
          </Shell>
        </AuthContext.Provider>
      )
    }
    return <NotFound />
  }

  return (
    <>
      {error && <p className="banner" role="alert">{error}</p>}
      {page()}
    </>
  )
}

export default App
