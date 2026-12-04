import { http } from '../../shared/http.ts'
import type { User } from '../../shared/types.ts'

export interface RegisterInput {
  fullName: string
  email: string
  password: string
  role: 'student' | 'teacher'
  subject?: string
  qualification?: string
}

/** Students come back signed in (a User). Teachers get a message and must wait for approval. */
export type RegisterResult = User | { message: string }

export const authApi = {
  me: () => http<User>('/auth/me'),
  login: (email: string, password: string) => http<User>('/auth/login', 'POST', { email, password }),
  register: (input: RegisterInput) => http<RegisterResult>('/auth/register', 'POST', input),
  logout: () => http<void>('/auth/logout', 'POST'),
}
