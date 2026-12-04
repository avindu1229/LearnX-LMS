export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

/** Calls the backend (the browser sends the sign-in cookie automatically). */
export async function http<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  let response: Response
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check your connection.')
  }

  if (!response.ok) {
    const problem = await response.json().catch(() => null)
    // Validation errors arrive as { errors: { Field: [messages] } }.
    const validation = problem?.errors ? Object.values(problem.errors).flat().join(' ') : ''
    const fallback =
      response.status === 429 ? 'Too many attempts. Wait a minute and try again.' : 'Something went wrong. Please try again.'
    throw new ApiError(response.status, validation || problem?.message || fallback)
  }

  const text = await response.text()
  return (text ? JSON.parse(text) : undefined) as T
}
