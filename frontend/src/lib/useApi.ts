import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiError } from './api'

/** What useApi gives back to a page. */
export interface ApiState<T> {
  data: T | null
  error: string | null
  loading: boolean
  /** Loads the data again. */
  reload: () => void
  /** Shows new data without asking the server again. */
  setData: (data: T) => void
}

/**
 * Loads data when the component appears, and again when a value in `deps` changes.
 *
 *   const { data, error, loading, reload } = useApi(() => api.get<Course[]>('/courses/mine'), [])
 *   const state = useApi(() => api.get<Course>(`/courses/${id}`), [id])
 */
export function useApi<T>(load: () => Promise<T>, deps: unknown[]): ApiState<T> {
  const [version, setVersion] = useState(0)
  const key = `${JSON.stringify(deps)}#${version}`
  const [result, setResult] = useState<{ key: string | null; data: T | null; error: string | null }>({
    key: null,
    data: null,
    error: null,
  })

  const loadRef = useRef(load)
  useEffect(() => {
    loadRef.current = load
  })

  useEffect(() => {
    let cancelled = false
    loadRef
      .current()
      .then((data) => {
        if (!cancelled) setResult({ key, data, error: null })
      })
      .catch((e: unknown) => {
        if (!cancelled) setResult((r) => ({ key, data: r.data, error: errorMessage(e) }))
      })
    return () => {
      cancelled = true
    }
  }, [key])

  const reload = useCallback(() => setVersion((v) => v + 1), [])
  const setData = useCallback((data: T) => setResult((r) => ({ ...r, data })), [])

  return {
    data: result.data,
    error: result.key === key ? result.error : null,
    loading: result.key !== key,
    reload,
    setData,
  }
}

/** Turns any thrown value into a message for the user. */
export function errorMessage(e: unknown): string {
  return e instanceof ApiError || e instanceof Error ? e.message : 'Something went wrong.'
}
