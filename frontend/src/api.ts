export type Role = 'student' | 'teacher' | 'admin'

export interface User {
  id: number
  fullName: string
  email: string
  role: Role
}

export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  let response: Response
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check your connection.')
  }

  if (!response.ok) {
    const problem = await response.json().catch(() => null)
    // Validation errors arrive as { errors: { Field: [messages] } }.
    const validation = problem?.errors ? Object.values(problem.errors).flat().join(' ') : ''
    const fallback =
      response.status === 429
        ? 'Too many attempts. Wait a minute and try again.'
        : 'Something went wrong. Please try again.'
    throw new ApiError(response.status, validation || problem?.message || fallback)
  }

  return response.status === 204 ? (undefined as T) : response.json()
}

export const api = {
  me: () => request<User>('/auth/me'),
  login: (email: string, password: string) =>
    request<User>('/auth/login', 'POST', { email, password }),
  register: (fullName: string, email: string, password: string) =>
    request<User>('/auth/register', 'POST', { fullName, email, password }),
  logout: () => request<void>('/auth/logout', 'POST'),
  listUsers: () => request<User[]>('/users'),
  createStaff: (fullName: string, email: string, password: string, role: Role) =>
    request<User>('/users', 'POST', { fullName, email, password, role }),
}
