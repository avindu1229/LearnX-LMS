import { Navigate, type RouteObject } from 'react-router'
import { PublicOnly } from './guards'
import { LandingPage } from '../modules/identity/landing/LandingPage'
import { LoginPage } from '../modules/identity/signIn/LoginPage'
import { RegisterStudentPage } from '../modules/identity/signIn/RegisterStudentPage'
import { RegisterLecturerPage } from '../modules/identity/signIn/RegisterLecturerPage'
import { ForgotPasswordPage } from '../modules/identity/signIn/ForgotPasswordPage'
import { ResetPasswordPage } from '../modules/identity/signIn/ResetPasswordPage'

/** The pages that open without signing in: landing, sign-in, sign-up and forgotten password. */
export const publicRoutes: RouteObject[] = [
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
  // Everyone uses the same sign-in page, so an old lecturer link goes there too.
  { path: '/login/teacher', element: <Navigate to="/login" replace /> },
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
]
