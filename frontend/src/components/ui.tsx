/**
 * Shared building blocks. Use these instead of raw HTML so every page looks the same
 * and the Figma design can be applied in one place (styles/theme.css).
 */
import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react'
import type { LucideIcon } from 'lucide-react'
import { Construction, TrendingDown, TrendingUp } from 'lucide-react'
import { humanize } from '../lib/format'
import { Sparkline, chartColors } from './charts'
import { CountUp, Stagger, StaggerItem } from './motion'

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'ai'

export function Button({
  variant = 'primary',
  loading,
  children,
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; loading?: boolean }) {
  return (
    <button {...props} className={`btn btn-${variant} ${className}`} disabled={loading || props.disabled}>
      {loading ? <span className="spinner spinner-sm" aria-hidden /> : null}
      {children}
    </button>
  )
}

interface FieldProps {
  label: string
  hint?: string
  error?: string
}

export function TextField({
  label,
  hint,
  error,
  id,
  ...props
}: FieldProps & InputHTMLAttributes<HTMLInputElement>) {
  const fieldId = id ?? props.name
  return (
    <div className="field">
      <label htmlFor={fieldId}>
        {label}
        {props.required ? <span className="required"> *</span> : null}
      </label>
      <input id={fieldId} aria-invalid={!!error} {...props} />
      {error ? (
        <small className="field-error">{error}</small>
      ) : hint ? (
        <small className="hint">{hint}</small>
      ) : null}
    </div>
  )
}

export function TextArea({
  label,
  hint,
  error,
  id,
  ...props
}: FieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const fieldId = id ?? props.name
  return (
    <div className="field">
      <label htmlFor={fieldId}>
        {label}
        {props.required ? <span className="required"> *</span> : null}
      </label>
      <textarea id={fieldId} aria-invalid={!!error} {...props} />
      {error ? (
        <small className="field-error">{error}</small>
      ) : hint ? (
        <small className="hint">{hint}</small>
      ) : null}
    </div>
  )
}

export function SelectField({
  label,
  hint,
  error,
  id,
  children,
  ...props
}: FieldProps & SelectHTMLAttributes<HTMLSelectElement>) {
  const fieldId = id ?? props.name
  return (
    <div className="field">
      <label htmlFor={fieldId}>{label}</label>
      <select id={fieldId} {...props}>
        {children}
      </select>
      {error ? (
        <small className="field-error">{error}</small>
      ) : hint ? (
        <small className="hint">{hint}</small>
      ) : null}
    </div>
  )
}

/**
 * A white panel. `icon` shows a small coloured icon next to the title.
 * `ai` gives the violet AI look — use it ONLY for AI features.
 */
export function Card({
  title,
  icon: Icon,
  actions,
  ai,
  children,
  className = '',
}: {
  title?: ReactNode
  icon?: LucideIcon
  actions?: ReactNode
  ai?: boolean
  children: ReactNode
  className?: string
}) {
  return (
    <section className={`card ${ai ? 'card-ai' : ''} ${className}`}>
      {title || actions ? (
        <header className="card-header">
          {title ? (
            <div className="card-title">
              {Icon ? (
                <span className="card-title-icon">
                  <Icon size={16} />
                </span>
              ) : null}
              <h2>{title}</h2>
            </div>
          ) : (
            <span />
          )}
          {actions}
        </header>
      ) : null}
      {children}
    </section>
  )
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string
  subtitle?: ReactNode
  actions?: ReactNode
}) {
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

export function Alert({
  kind = 'error',
  children,
}: {
  kind?: 'error' | 'success' | 'info' | 'warning'
  children: ReactNode
}) {
  return (
    <div className={`alert alert-${kind}`} role={kind === 'error' ? 'alert' : 'status'}>
      {children}
    </div>
  )
}

const badgeTone: Record<string, string> = {
  ACTIVE: 'green',
  APPROVED: 'green',
  PUBLISHED: 'green',
  PENDING: 'amber',
  PENDING_PAYMENT: 'amber',
  DRAFT: 'amber',
  SUSPENDED: 'red',
  REJECTED: 'red',
  LOGIN_FAILED: 'red',
  LOGIN_BLOCKED: 'red',
  DEACTIVATED: 'gray',
  ARCHIVED: 'gray',
  CANCELLED: 'gray',
  SCHEDULED: 'blue',
  UPCOMING: 'blue',
  OPEN: 'green',
  CLOSED: 'gray',
  IN_PROGRESS: 'amber',
  SUBMITTED: 'blue',
  AUTO_SUBMITTED: 'blue',
  IMPORTANT: 'amber',
  URGENT: 'red',
  AWAITING_SLIP: 'amber',
  VERIFIED: 'teal',
  RELEASED: 'green',
  NORMAL: 'green',
  REVIEW_RECOMMENDED: 'amber',
  AI: 'violet',
  EASY: 'green',
  MEDIUM: 'amber',
  HARD: 'red',
  student: 'teal',
  lecturer: 'blue',
  admin: 'slate',
}

/** Coloured label for a status, role or event code. */
export function Badge({ value, label }: { value: string; label?: string }) {
  return <span className={`badge badge-${badgeTone[value] ?? 'gray'}`}>{label ?? humanize(value)}</span>
}

export function Spinner({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="loading">
      <span className="spinner" aria-hidden /> {label}
    </div>
  )
}

export function EmptyState({
  title,
  icon: Icon,
  children,
}: {
  title: string
  icon?: LucideIcon
  children?: ReactNode
}) {
  return (
    <div className="empty">
      {Icon ? (
        <span className="empty-icon">
          <Icon size={20} />
        </span>
      ) : null}
      <strong>{title}</strong>
      {children ? <p className="muted">{children}</p> : null}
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

export function Pagination({
  page,
  pageSize,
  total,
  onPage,
}: {
  page: number
  pageSize: number
  total: number
  onPage: (p: number) => void
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize))
  if (pages <= 1) return null
  return (
    <nav className="pagination" aria-label="Pages">
      <Button variant="secondary" disabled={page <= 1} onClick={() => onPage(page - 1)}>
        Previous
      </Button>
      <span className="muted">
        Page {page} of {pages}
      </span>
      <Button variant="secondary" disabled={page >= pages} onClick={() => onPage(page + 1)}>
        Next
      </Button>
    </nav>
  )
}

type Tone = 'blue' | 'green' | 'amber' | 'red' | 'violet' | 'sky'
const toneColor: Record<Tone, string> = {
  blue: chartColors[0],
  green: '#15803d',
  amber: chartColors[1],
  red: '#dc2626',
  violet: '#7c3aed',
  sky: chartColors[2],
}

/**
 * A number tile for dashboards. Numbers count up when they appear.
 *   <StatCard label="Students" value={120} icon={Users} trend={12} spark={[3, 5, 8, 7]} />
 * `trend` is a % change (positive = up). `sample` adds a "Sample" tag for data that is not real yet.
 */
export function StatCard({
  label,
  value,
  tone = 'blue',
  icon: Icon,
  trend,
  spark,
  suffix,
  sample,
  hint,
}: {
  label: string
  value: ReactNode
  tone?: Tone
  icon?: LucideIcon
  trend?: number
  spark?: number[]
  suffix?: string
  sample?: boolean
  hint?: ReactNode
}) {
  return (
    <div className={`stat stat-${tone}`}>
      <div className="stat-top">
        <span className="stat-label">{label}</span>
        {Icon ? (
          <span className="stat-icon">
            <Icon size={17} />
          </span>
        ) : null}
      </div>
      <strong className="stat-value">
        {typeof value === 'number' ? <CountUp value={value} suffix={suffix} /> : value}
      </strong>
      {trend !== undefined || spark || sample ? (
        <div className="stat-foot">
          <span style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
            {trend !== undefined ? (
              <span className={`trend ${trend >= 0 ? 'trend-up' : 'trend-down'}`}>
                {trend >= 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                {Math.abs(trend)}%
              </span>
            ) : null}
            {sample ? (
              <span className="sample-tag" title="Example numbers until this module is connected">
                Sample
              </span>
            ) : null}
          </span>
          {spark ? <Sparkline data={spark} color={toneColor[tone]} /> : null}
        </div>
      ) : hint ? (
        <div className="stat-hint">{hint}</div>
      ) : null}
    </div>
  )
}

/** Small "Sample" tag for cards that show example data until the real module is connected. */
export function SampleTag() {
  return (
    <span className="sample-tag" title="Example numbers until this module is connected">
      Sample data
    </span>
  )
}

/**
 * Placeholder for a page a module member has not built yet.
 * `features` lists what the page must do (taken from that module's guide), so the owner knows exactly what to build.
 *   <ComingSoon title="Question bank" owner="Module 3" icon={FileQuestionMark} features={['Create questions', …]}>Short description.</ComingSoon>
 */
export function ComingSoon({
  title,
  owner,
  children,
  features,
  icon: Icon = Construction,
  ai,
}: {
  title: string
  owner: string
  children?: ReactNode
  features?: string[]
  icon?: LucideIcon
  ai?: boolean
}) {
  return (
    <>
      <PageHeader title={title} subtitle={children} />
      <Stagger className="planned">
        <StaggerItem>
          <section className={`card planned-hero ${ai ? 'card-ai' : ''}`}>
            <span className={`planned-icon ${ai ? 'ai' : ''}`}>
              <Icon size={26} />
            </span>
            <div>
              <span className="badge badge-amber">Coming soon</span>
              <h2 style={{ marginTop: '0.4rem' }}>
                This page is being built by <strong>{owner}</strong>
              </h2>
              <p className="muted">
                The design, menu link and page are ready. The module owner adds the real content here.
              </p>
            </div>
          </section>
        </StaggerItem>
        {features?.length ? (
          <StaggerItem>
            <section className="card">
              <header className="card-header">
                <h2>What this page will have</h2>
                <span className="muted">{features.length} features</span>
              </header>
              <ul className="planned-list">
                {features.map((f, i) => (
                  <li key={f}>
                    <span className="planned-num">{i + 1}</span>
                    {f}
                  </li>
                ))}
              </ul>
            </section>
          </StaggerItem>
        ) : null}
      </Stagger>
    </>
  )
}
