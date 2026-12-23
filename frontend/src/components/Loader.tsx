import type { ReactNode } from 'react'
import { Alert } from './Messages'

/** A turning circle while something loads. */
export function Spinner({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="loading">
      <span className="spinner" aria-hidden /> {label}
    </div>
  )
}

/** A shimmering grey block to show while something loads. */
export function Skeleton({
  height = 16,
  width = '100%',
  style,
}: {
  height?: number | string
  width?: number | string
  style?: React.CSSProperties
}) {
  return <div className="skeleton" style={{ height, width, ...style }} aria-hidden />
}

/** Shows loading / error / content for data from useApi. */
export function Loader<T>({
  state,
  children,
}: {
  state: { data: T | null; error: string | null; loading: boolean }
  children: (data: T) => ReactNode
}) {
  if (state.error) return <Alert>{state.error}</Alert>
  if (state.loading && state.data === null) return <Spinner />
  return state.data === null ? null : <>{children(state.data)}</>
}
