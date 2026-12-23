/** An error from the backend, with the message to show to the user. */
export class ApiError extends Error {
  readonly status: number
  readonly code?: string
  readonly fieldErrors?: Record<string, string[]>

  constructor(status: number, message: string, code?: string, fieldErrors?: Record<string, string[]>) {
    super(message)
    this.status = status
    this.code = code
    this.fieldErrors = fieldErrors
  }
}

/** Fired when the session ends (signed out elsewhere, suspended, expired). AuthProvider listens. */
export const SESSION_ENDED_EVENT = 'learnx:session-ended'
/** Fired when the user must choose a new password first. */
export const PASSWORD_CHANGE_REQUIRED_EVENT = 'learnx:password-change-required'
/** Fired when the server says "not allowed". Maybe another account signed in from another tab. */
export const NOT_ALLOWED_EVENT = 'learnx:not-allowed'

/** Sends one request, and turns every problem into an ApiError. */
async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const isForm = body instanceof FormData
  let response: Response
  try {
    response = await fetch(`/api${path}`, {
      method,
      credentials: 'same-origin',
      headers: body === undefined || isForm ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check your connection and try again.')
  }

  if (response.status === 204) return undefined as T
  const data = await response.json().catch(() => null)

  // Something went wrong: tell the app if the session ended, then throw the error.
  if (!response.ok) {
    if (response.status === 401 && !path.startsWith('/auth/'))
      window.dispatchEvent(new Event(SESSION_ENDED_EVENT))
    if (data?.code === 'password_change_required')
      window.dispatchEvent(new Event(PASSWORD_CHANGE_REQUIRED_EVENT))
    if (response.status === 403) window.dispatchEvent(new Event(NOT_ALLOWED_EVENT))
    const fallback =
      response.status === 403
        ? 'You do not have permission to do that.'
        : `Request failed (${response.status}).`
    throw new ApiError(response.status, data?.error ?? fallback, data?.code, data?.errors)
  }
  return data as T
}

/**
 * The only way the frontend talks to the backend.
 *
 *   const courses = await api.get<Course[]>('/courses/mine')
 *   await api.post('/notifications/5/read')
 *
 * The session cookie is sent automatically. Errors throw ApiError with the backend's message.
 */
export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T = void>(path: string, body?: unknown) => request<T>('POST', path, body ?? {}),
  put: <T = void>(path: string, body?: unknown) => request<T>('PUT', path, body ?? {}),
  delete: <T = void>(path: string) => request<T>('DELETE', path),
  /** For file uploads: pass a FormData. */
  upload: <T = void>(path: string, form: FormData) => request<T>('POST', path, form),
}

/** Builds "?a=1&b=2", skipping empty values. */
export function query(params: Record<string, string | number | undefined | null>): string {
  const q = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') q.set(key, String(value))
  }
  const s = q.toString()
  return s ? `?${s}` : ''
}
