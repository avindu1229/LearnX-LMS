/**
 * Shared charts (built on Recharts, https://recharts.org). Use these in every module so all
 * charts look the same: same colours, same tooltip, same thin grid, same animation.
 *
 *   <AreaTrend data={rows} xKey="day" series={[{ key: 'hours', label: 'Study hours' }]} />
 *   <BarCompare data={rows} xKey="topic" series={[{ key: 'score', label: 'Avg score' }]} unit="%" />
 *   <Donut data={[{ name: 'Students', value: 120 }, …]} centerLabel="users" />
 *   <ProgressRing value={72} label="of weekly goal" />
 *   <Sparkline data={[3, 5, 4, 8]} />
 *
 * Colours: series get chartColors[0], [1], … in order (blue, amber, cyan, pink, green).
 * These were checked for colour-blind safety; don't pick your own colours.
 */
import { motion } from 'motion/react'
import { useId } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from 'recharts'

/** Same values as --chart-1 … --chart-5 in theme.css. */
export const chartColors = ['#2f54eb', '#d97706', '#0891b2', '#db2777', '#4d7c0f'] as const

export interface Series {
  key: string
  label: string
}
type Row = Record<string, string | number>

const axis = { stroke: '#9aa3b2', fontSize: 12, tickLine: false, axisLine: false } as const

function ChartTooltip({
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

/** Change over time: soft gradient areas with a 2px line. */
export function AreaTrend({
  data,
  xKey,
  series,
  height = 220,
  unit,
}: {
  data: Row[]
  xKey: string
  series: Series[]
  height?: number
  unit?: string
}) {
  const id = useId().replace(/:/g, '')
  return (
    <div>
      <ChartLegend series={series} />
      <ResponsiveContainer width="100%" height={height}>
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <defs>
            {series.map((s, i) => (
              <linearGradient key={s.key} id={`${id}-${i}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={chartColors[i]} stopOpacity={0.28} />
                <stop offset="100%" stopColor={chartColors[i]} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid vertical={false} stroke="#e9edf5" />
          <XAxis dataKey={xKey} {...axis} />
          <YAxis {...axis} allowDecimals={false} />
          <Tooltip
            content={<ChartTooltip unit={unit} />}
            cursor={{ stroke: '#c3cbe0', strokeDasharray: '4 4' }}
          />
          {series.map((s, i) => (
            <Area
              key={s.key}
              type="monotone"
              dataKey={s.key}
              name={s.label}
              stroke={chartColors[i]}
              strokeWidth={2}
              fill={`url(#${id}-${i})`}
              activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff' }}
              animationDuration={900}
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

/** Compare amounts across categories. `horizontal` puts long labels on the left. */
export function BarCompare({
  data,
  xKey,
  series,
  height = 220,
  unit,
  horizontal,
}: {
  data: Row[]
  xKey: string
  series: Series[]
  height?: number
  unit?: string
  horizontal?: boolean
}) {
  return (
    <div>
      <ChartLegend series={series} />
      <ResponsiveContainer width="100%" height={height}>
        <BarChart
          data={data}
          layout={horizontal ? 'vertical' : 'horizontal'}
          barGap={2}
          margin={{ top: 8, right: 8, left: horizontal ? 8 : -18, bottom: 0 }}
        >
          <CartesianGrid vertical={!!horizontal} horizontal={!horizontal} stroke="#e9edf5" />
          {horizontal ? (
            <>
              <XAxis type="number" {...axis} />
              <YAxis type="category" dataKey={xKey} {...axis} width={110} />
            </>
          ) : (
            <>
              <XAxis dataKey={xKey} {...axis} />
              <YAxis {...axis} allowDecimals={false} />
            </>
          )}
          <Tooltip content={<ChartTooltip unit={unit} />} cursor={{ fill: 'rgb(47 84 235 / 0.06)' }} />
          {series.map((s, i) => (
            <Bar
              key={s.key}
              dataKey={s.key}
              name={s.label}
              fill={chartColors[i]}
              radius={horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0]}
              maxBarSize={28}
              animationDuration={900}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

/** Parts of a whole (keep it to 5 slices or fewer). Shows the total in the middle and a legend beside it. */
export function Donut({
  data,
  centerLabel,
  unit,
}: {
  data: { name: string; value: number }[]
  centerLabel?: string
  unit?: string
}) {
  const total = data.reduce((sum, d) => sum + d.value, 0)
  return (
    <div className="donut-wrap">
      <div style={{ position: 'relative', width: 150, height: 150 }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius={50}
              outerRadius={72}
              paddingAngle={2}
              stroke="#fff"
              strokeWidth={2}
              cornerRadius={4}
              animationDuration={900}
            >
              {data.map((d, i) => (
                <Cell key={d.name} fill={chartColors[i % chartColors.length]} />
              ))}
            </Pie>
            <Tooltip content={<ChartTooltip unit={unit} />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="donut-center">
          <div>
            <strong>{total.toLocaleString()}</strong>
            <small>{centerLabel}</small>
          </div>
        </div>
      </div>
      <ul className="legend-list">
        {data.map((d, i) => (
          <li key={d.name}>
            <i style={{ background: chartColors[i % chartColors.length] }} />
            {d.name}
            <b>
              {d.value.toLocaleString()}
              {unit}
            </b>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** A tiny line with no axes, for inside a stat tile. */
export function Sparkline({
  data,
  color = chartColors[0],
  width = 88,
  height = 28,
}: {
  data: number[]
  color?: string
  width?: number
  height?: number
}) {
  const rows = data.map((v, i) => ({ i, v }))
  return (
    <LineChart
      width={width}
      height={height}
      data={rows}
      margin={{ top: 3, right: 3, bottom: 3, left: 3 }}
      aria-hidden
    >
      <Line
        type="monotone"
        dataKey="v"
        stroke={color}
        strokeWidth={2}
        dot={false}
        isAnimationActive
        animationDuration={1000}
      />
    </LineChart>
  )
}

/** A circular progress meter (0–100). */
export function ProgressRing({
  value,
  size = 132,
  label,
  color = chartColors[0],
}: {
  value: number
  size?: number
  label?: string
  color?: string
}) {
  const stroke = 11
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const pct = Math.max(0, Math.min(100, value))
  return (
    <div
      style={{ position: 'relative', width: size, height: size }}
      role="img"
      aria-label={`${pct}% ${label ?? ''}`}
    >
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e9edf5" strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - pct / 100) }}
          transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <div className="donut-center">
        <div>
          <strong>{pct}%</strong>
          <small>{label}</small>
        </div>
      </div>
    </div>
  )
}
