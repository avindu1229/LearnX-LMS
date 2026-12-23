import { Line, LineChart } from 'recharts'
import { chartColors } from './chartStyle'

/** A tiny line with no axes, for inside a stat tile. Example: <Sparkline data={[3, 5, 4, 8]} /> */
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
