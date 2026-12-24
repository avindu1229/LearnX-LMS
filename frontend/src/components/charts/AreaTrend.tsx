import { useId } from 'react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartLegend, ChartTooltip } from './ChartParts'
import { axis, chartColors, type Row, type Series } from './chartStyle'

/** Change over time. Example: <AreaTrend data={rows} xKey="day" series={[{ key: 'hours', label: 'Study hours' }]} /> */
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
