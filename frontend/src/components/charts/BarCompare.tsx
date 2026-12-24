import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartLegend, ChartTooltip } from './ChartParts'
import { axis, chartColors, type Row, type Series } from './chartStyle'

/** Compares amounts. Example: <BarCompare data={rows} xKey="topic" series={[{ key: 'score', label: 'Avg score' }]} unit="%" />. `horizontal` puts long labels on the left. */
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
