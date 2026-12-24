import { type LucideIcon, TrendingDown, TrendingUp } from 'lucide-react'
import type { ReactNode } from 'react'
import { chartColors } from './charts/chartStyle'
import { Sparkline } from './charts/Sparkline'
import { CountUp } from './motion/CountUp'

/** The colours a tile can have. */
type Tone = 'blue' | 'green' | 'amber' | 'red' | 'violet' | 'sky'

/** The colour of the small line in each tile. */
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
