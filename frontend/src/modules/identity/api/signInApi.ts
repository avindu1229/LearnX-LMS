import { api } from '../../../lib/api'

/** Calls for signing up and for passwords. */
export const signInApi = {
  config: () => api.get<{ lecturerSelfRegistration: boolean }>('/auth/config'),
  /** The backend creates the student number (e.g. 001A) and returns it. */
  registerStudent: (body: {
    fullName: string
    email: string
    phone: string
    institution: string
    password: string
    preferredLanguage?: string
  }) => api.post<{ message: string; studentNumber?: string }>('/auth/register/student', body),
  registerLecturer: (body: {
    fullName: string
    email: string
    phone: string
    department: string
    workplace: string
    qualificationLevel: string
    qualification: string
    yearsExperience: number
    aboutTeaching: string
    profileLink: string
    password: string
  }) => api.post<{ message: string }>('/auth/register/lecturer', body),
  forgotPassword: (email: string) => api.post<{ message: string }>('/auth/forgot-password', { email }),
  resetPassword: (token: string, newPassword: string) =>
    api.post<{ message: string }>('/auth/reset-password', { token, newPassword }),
  changePassword: (currentPassword: string, newPassword: string) =>
    api.post('/auth/change-password', { currentPassword, newPassword }),
}
