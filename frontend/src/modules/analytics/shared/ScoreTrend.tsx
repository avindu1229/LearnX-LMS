import { Area, AreaChart, CartesianGrid, ReferenceDot, ResponsiveContainer } from 'recharts'
import { Tooltip, type TooltipContentProps, XAxis, YAxis } from 'recharts'
import { axis, chartColors } from '../../../components/charts/chartStyle'
import { shortDate } from './dates'

/** One result in the chart. */
export type ScorePoint = { title: string; date: string; score: number }

/** The small box under the mouse: the exam, the date and the score. */
function PointBox({ active, payload }: Partial<TooltipContentProps<number, string>>) {
  const point = payload?.[0]?.payload as ScorePoint | undefined
  if (!active || !point) return null
  return (
    <div className="chart-tooltip">
      <div className="label">{point.title}</div>
      <div className="row">
        <strong>{point.score}%</strong> {shortDate(point.date)}
      </div>
    </div>
  )
}

/** Scores over time, always from 0 to 100. The newest score is written on the line. */
export function ScoreTrend({ points, height = 240 }: { points: ScorePoint[]; height?: number }) {
  if (points.length === 0) return <p className="muted">No results yet.</p>
  const rows = points.map((point, i) => ({ ...point, place: i }))
  const last = rows[rows.length - 1]
  const falling = rows.length > 1 && last.score < rows[rows.length - 2].score
  const summary = points.map((p) => `${p.title} ${p.score}%`).join(', ')
  return (
    <div role="img" aria-label={`Scores over time: ${summary}`}>
      <ResponsiveContainer width="100%" height={height}>
        <AreaChart data={rows} margin={{ top: 22, right: 26, left: -14, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey="place" {...axis} tickFormatter={(i: number) => shortDate(rows[i].date)} />
          <YAxis {...axis} domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} unit="%" />
          <Tooltip content={<PointBox />} cursor={{ stroke: 'var(--border-strong)' }} />
          <Area
            dataKey="score"
            type="monotone"
            stroke={chartColors[0]}
            strokeWidth={2}
            fill={chartColors[0]}
            fillOpacity={0.1}
            dot={{ r: 4, fill: chartColors[0], fillOpacity: 1, stroke: 'var(--surface)', strokeWidth: 2 }}
            activeDot={{ r: 6, stroke: 'var(--surface)', strokeWidth: 2 }}
          />
          <ReferenceDot
            x={last.place}
            y={last.score}
            r={0}
            label={{
              value: `${Math.round(last.score)}%`,
              position: falling ? 'bottom' : 'top',
              offset: 10,
              fill: 'var(--text)',
              fontWeight: 700,
            }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
