import type { InputHTMLAttributes, ReactNode } from 'react'
import type { AsyncState } from '../useAsync.ts'

export function GlassCard({ className = '', children }: { className?: string; children: ReactNode }) {
  return <section className={`glass ${className}`}>{children}</section>
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="page-head">
      <div>
        <h1>{title}</h1>
        {subtitle && <p className="muted">{subtitle}</p>}
      </div>
      {actions}
    </div>
  )
}

export function StatCard({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="glass stat">
      <small>{label}</small>
      <strong>{value}</strong>
      {hint && <em>{hint}</em>}
    </div>
  )
}

export function Badge({ tone = 'neutral', children }: { tone?: 'neutral' | 'good' | 'warn' | 'bad' | 'info'; children: ReactNode }) {
  return <span className={`badge ${tone}`}>{children}</span>
}

const statusTone = { active: 'good', approved: 'good', published: 'good', pending: 'warn', rejected: 'bad', draft: 'neutral' } as const
export function StatusBadge({ status }: { status: string }) {
  return <Badge tone={statusTone[status as keyof typeof statusTone] ?? 'neutral'}>{status}</Badge>
}

export function Notice({ kind, children }: { kind: 'error' | 'success'; children: ReactNode }) {
  return (
    <p className={`notice ${kind}`} role={kind === 'error' ? 'alert' : 'status'}>
      {children}
    </p>
  )
}

export function Field({ label, ...input }: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="field">
      <span>{label}</span>
      <input required {...input} />
    </label>
  )
}

export interface Column<T> {
  header: string
  cell: (row: T) => ReactNode
}

export function DataTable<T>({ rows, columns, empty }: { rows: T[]; columns: Column<T>[]; empty: string }) {
  if (rows.length === 0) return <p className="muted pad">{empty}</p>
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>{columns.map((c) => <th key={c.header}>{c.header}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>{columns.map((c) => <td key={c.header}>{c.cell(row)}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** Shows a loading or error message until the data is ready, then renders `children(data)`. */
export function Async<T>({ state, children }: { state: AsyncState<T>; children: (data: T) => ReactNode }) {
  if (state.loading && !state.data) return <p className="muted pad" role="status">Loading…</p>
  if (state.error) return <Notice kind="error">{state.error}</Notice>
  return <>{children(state.data as T)}</>
}

export function BarChart({ data, format }: { data: { label: string; value: number }[]; format: (n: number) => string }) {
  const max = Math.max(...data.map((d) => d.value), 1)
  return (
    <div className="chart" role="img" aria-label="Bar chart">
      {data.map((d) => (
        <div className="chart-col" key={d.label}>
          <span className="chart-value">{d.value > 0 ? format(d.value) : ''}</span>
          <div className="chart-bar" style={{ height: `${Math.max((d.value / max) * 100, d.value > 0 ? 4 : 1)}%` }} />
          <small>{d.label}</small>
        </div>
      ))}
    </div>
  )
}

export const money = (n: number) => `LKR ${n.toLocaleString('en-US', { maximumFractionDigits: 0 })}`
export const shortDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
export const when = (iso: string) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
