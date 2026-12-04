/**
 * Shared building blocks. Use these instead of raw HTML so every page looks the same
 * and the Figma design can be applied in one place (styles/theme.css).
 */
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'
import { humanize } from '../lib/format'

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost'

export function Button({ variant = 'primary', loading, children, className = '', ...props }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; loading?: boolean }) {
  return (
    <button className={`btn btn-${variant} ${className}`} disabled={loading || props.disabled} {...props}>
      {loading ? <span className="spinner spinner-sm" aria-hidden /> : null}
      {children}
    </button>
  )
}

interface FieldProps { label: string; hint?: string; error?: string }

export function TextField({ label, hint, error, id, ...props }: FieldProps & InputHTMLAttributes<HTMLInputElement>) {
  const fieldId = id ?? props.name
  return (
    <div className="field">
      <label htmlFor={fieldId}>{label}{props.required ? <span className="required"> *</span> : null}</label>
      <input id={fieldId} aria-invalid={!!error} {...props} />
      {error ? <small className="field-error">{error}</small> : hint ? <small className="hint">{hint}</small> : null}
    </div>
  )
}

export function TextArea({ label, hint, error, id, ...props }: FieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const fieldId = id ?? props.name
  return (
    <div className="field">
      <label htmlFor={fieldId}>{label}{props.required ? <span className="required"> *</span> : null}</label>
      <textarea id={fieldId} aria-invalid={!!error} {...props} />
      {error ? <small className="field-error">{error}</small> : hint ? <small className="hint">{hint}</small> : null}
    </div>
  )
}

export function SelectField({ label, hint, error, id, children, ...props }: FieldProps & SelectHTMLAttributes<HTMLSelectElement>) {
  const fieldId = id ?? props.name
  return (
    <div className="field">
      <label htmlFor={fieldId}>{label}</label>
      <select id={fieldId} {...props}>{children}</select>
      {error ? <small className="field-error">{error}</small> : hint ? <small className="hint">{hint}</small> : null}
    </div>
  )
}

export function Card({ title, actions, children, className = '' }: { title?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`card ${className}`}>
      {title || actions ? (
        <header className="card-header">
          {title ? <h2>{title}</h2> : <span />}
          {actions}
        </header>
      ) : null}
      {children}
    </section>
  )
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="page-header">
      <div>
        <h1>{title}</h1>
        {subtitle ? <p className="muted">{subtitle}</p> : null}
      </div>
      {actions ? <div className="page-actions">{actions}</div> : null}
    </header>
  )
}

export function Alert({ kind = 'error', children }: { kind?: 'error' | 'success' | 'info' | 'warning'; children: ReactNode }) {
  return <div className={`alert alert-${kind}`} role={kind === 'error' ? 'alert' : 'status'}>{children}</div>
}

const badgeTone: Record<string, string> = {
  ACTIVE: 'green', APPROVED: 'green', PUBLISHED: 'green',
  PENDING: 'amber', PENDING_PAYMENT: 'amber', DRAFT: 'amber',
  SUSPENDED: 'red', REJECTED: 'red', LOGIN_FAILED: 'red', LOGIN_BLOCKED: 'red',
  DEACTIVATED: 'gray', ARCHIVED: 'gray', CANCELLED: 'gray',
  student: 'blue', lecturer: 'violet', admin: 'slate',
}

/** Coloured label for a status, role or event code. */
export function Badge({ value, label }: { value: string; label?: string }) {
  return <span className={`badge badge-${badgeTone[value] ?? 'gray'}`}>{label ?? humanize(value)}</span>
}

export function Spinner({ label = 'Loading…' }: { label?: string }) {
  return <div className="loading"><span className="spinner" aria-hidden /> {label}</div>
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <strong>{title}</strong>
      {children ? <p className="muted">{children}</p> : null}
    </div>
  )
}

/** Shows loading / error / content for data from useApi. */
export function Loader<T>({ state, children }: { state: { data: T | null; error: string | null; loading: boolean }; children: (data: T) => ReactNode }) {
  if (state.error) return <Alert>{state.error}</Alert>
  if (state.loading && state.data === null) return <Spinner />
  return state.data === null ? null : <>{children(state.data)}</>
}

export function Pagination({ page, pageSize, total, onPage }: { page: number; pageSize: number; total: number; onPage: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / pageSize))
  if (pages <= 1) return null
  return (
    <nav className="pagination" aria-label="Pages">
      <Button variant="secondary" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</Button>
      <span className="muted">Page {page} of {pages}</span>
      <Button variant="secondary" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</Button>
    </nav>
  )
}

export function StatCard({ label, value, tone }: { label: string; value: ReactNode; tone?: 'blue' | 'green' | 'amber' | 'red' }) {
  return (
    <div className={`stat stat-${tone ?? 'blue'}`}>
      <span className="stat-label">{label}</span>
      <strong className="stat-value">{value}</strong>
    </div>
  )
}

/** Placeholder for pages a module member has not built yet. */
export function ComingSoon({ title, owner, children }: { title: string; owner: string; children?: ReactNode }) {
  return (
    <>
      <PageHeader title={title} />
      <Card>
        <EmptyState title="Coming soon">
          This page belongs to <strong>{owner}</strong>. {children}
        </EmptyState>
      </Card>
    </>
  )
}
