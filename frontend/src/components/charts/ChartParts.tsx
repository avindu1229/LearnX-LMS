import type { TooltipContentProps } from 'recharts'
import { chartColors, type Series } from './chartStyle'

/** The small box that shows the numbers under the mouse. */
export function ChartTooltip({
  active,
  payload,
  label,
  unit = '',
}: Partial<TooltipContentProps<number, string>> & { unit?: string }) {
  if (!active || !payload?.length) return null
  return (
    <div className="chart-tooltip">
      {label !== undefined ? <div className="label">{label}</div> : null}
      {payload.map((p) => (
        <div className="row" key={String(p.dataKey ?? p.name)}>
          <i style={{ background: (p.payload as { fill?: string })?.fill ?? p.color }} />
          {p.name}:{' '}
          <strong>
            {typeof p.value === 'number' ? p.value.toLocaleString() : p.value}
            {unit}
          </strong>
        </div>
      ))}
    </div>
  )
}

/** Legend shown only when there are 2+ series (one series is named by the card title). */
export function ChartLegend({ series }: { series: Series[] }) {
  if (series.length < 2) return null
  return (
    <div className="chart-legend" style={{ marginBottom: '0.5rem' }}>
      {series.map((s, i) => (
        <span key={s.key}>
          <i style={{ background: chartColors[i] }} />
          {s.label}
        </span>
      ))}
    </div>
  )
}
