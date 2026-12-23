import { createBrowserRouter, Link } from 'react-router'
import { AppLayout } from './layout/AppLayout'
import { PublicOnly, RequireAuth } from './guards'
import { modules } from './modules'
import { LandingPage } from '../modules/identity/landing/LandingPage'
import { LoginPage } from '../modules/identity/signIn/LoginPage'
import { RegisterStudentPage } from '../modules/identity/signIn/RegisterStudentPage'
import { RegisterLecturerPage } from '../modules/identity/signIn/RegisterLecturerPage'
import { ForgotPasswordPage } from '../modules/identity/signIn/ForgotPasswordPage'
import { ResetPasswordPage } from '../modules/identity/signIn/ResetPasswordPage'
import { ChangePasswordPage } from '../modules/identity/profile/ChangePasswordPage'
import { AuthShell } from '../modules/identity/signIn/AuthShell'

/** Shown when the address does not match any page. */
function NotFound() {
  return (
    <AuthShell title="Page not found">
      <p className="muted">The page you are looking for does not exist.</p>
      <p style={{ marginTop: '1rem' }}>
        <Link to="/">Go home</Link>
      </p>
    </AuthShell>
  )
}

/** Every page address in the app, and which page it opens. */
export const router = createBrowserRouter([
  // Public pages
  {
    path: '/',
    element: (
      <PublicOnly>
        <LandingPage />
      </PublicOnly>
    ),
  },
  {
    path: '/login',
    element: (
      <PublicOnly>
        <LoginPage />
      </PublicOnly>
    ),
  },
  {
    path: '/register',
    element: (
      <PublicOnly>
        <RegisterStudentPage />
      </PublicOnly>
    ),
  },
  {
    path: '/register/lecturer',
    element: (
      <PublicOnly>
        <RegisterLecturerPage />
      </PublicOnly>
    ),
  },
  {
    path: '/forgot-password',
    element: (
      <PublicOnly>
        <ForgotPasswordPage />
      </PublicOnly>
    ),
  },
  { path: '/reset-password', element: <ResetPasswordPage /> },

  // Signed-in pages: inside the sidebar layout, each limited to its roles
  {
    element: (
      <RequireAuth>
        <AppLayout />
      </RequireAuth>
    ),
    children: [
      { path: '/change-password', element: <ChangePasswordPage /> },
      ...modules
        .flatMap((m) => m.routes)
        .map((r) => ({
          path: r.path,
          element: (
            <RequireAuth roles={r.roles} superAdminOnly={r.superAdminOnly}>
              {r.element}
            </RequireAuth>
          ),
        })),
    ],
  },

  { path: '*', element: <NotFound /> },
])
