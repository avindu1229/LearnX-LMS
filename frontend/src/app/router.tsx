import { createBrowserRouter, Link } from 'react-router'
import { AppLayout } from './AppLayout'
import { PublicOnly, RequireAuth } from './guards'
import { modules } from './modules'
import { LandingPage } from '../modules/identity/pages/LandingPage'
import { LoginPage } from '../modules/identity/pages/LoginPage'
import { RegisterStudentPage } from '../modules/identity/pages/RegisterStudentPage'
import { RegisterLecturerPage } from '../modules/identity/pages/RegisterLecturerPage'
import { ForgotPasswordPage } from '../modules/identity/pages/ForgotPasswordPage'
import { ResetPasswordPage } from '../modules/identity/pages/ResetPasswordPage'
import { ChangePasswordPage } from '../modules/identity/pages/ChangePasswordPage'
import { AuthShell } from '../modules/identity/components/AuthShell'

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
          element: <RequireAuth roles={r.roles}>{r.element}</RequireAuth>,
        })),
    ],
  },

  { path: '*', element: <NotFound /> },
])
