import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { Spinner } from '../components/Loader'
import { homePath, useAuth } from './AuthContext'
import type { Role } from './types'

/**
 * Hides a page from people who are signed out or have the wrong role.
 * This is for user experience only: the BACKEND must still check every request.
 */
export function RequireAuth({
  roles,
  superAdminOnly,
  children,
}: {
  roles?: Role[]
  superAdminOnly?: boolean
  children: ReactNode
}) {
  const { user } = useAuth()
  const location = useLocation()

  if (user === undefined)
    return (
      <div className="public">
        <Spinner />
      </div>
    )
  if (user === null) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (user.mustChangePassword && location.pathname !== '/change-password')
    return <Navigate to="/change-password" replace />
  if (roles && !roles.includes(user.role)) return <Navigate to={homePath(user.role)} replace />
  if (superAdminOnly && !user.isSuperAdmin) return <Navigate to={homePath(user.role)} replace />
  return <>{children}</>
}

/** Sign-in and sign-up pages send a signed-in user to their dashboard. */
export function PublicOnly({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  if (user === undefined)
    return (
      <div className="public">
        <Spinner />
      </div>
    )
  if (user) return <Navigate to={homePath(user.role)} replace />
  return <>{children}</>
}
