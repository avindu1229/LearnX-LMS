import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer } from 'recharts'
import { Tooltip, type TooltipContentProps, XAxis, YAxis } from 'recharts'
import { axis } from '../../../components/charts/chartStyle'
import type { Mark } from '../api/marksApi'
import { shortDate } from '../shared/dates'
import { markKinds } from './markKinds'

/** The small box under the mouse: what it was, the kind, the mark and the date. */
function MarkBox({ active, payload }: Partial<TooltipContentProps<number, string>>) {
  const mark = payload?.[0]?.payload as Mark | undefined
  if (!active || !mark) return null
  return (
    <div className="chart-tooltip">
      <div className="label">{mark.title}</div>
      <div className="row">
        <i style={{ background: markKinds[mark.kind].color }} />
        {markKinds[mark.kind].label} <strong>{mark.percentage}%</strong> {shortDate(mark.date)}
      </div>
    </div>
  )
}

/** One bar for each mark, the newest on the right. The colour shows the kind of mark. */
export function MarksChart({ marks, height }: { marks: Mark[]; height: number }) {
  const rows = marks.map((mark, place) => ({ ...mark, place, fill: markKinds[mark.kind].color }))
  const summary = marks.map((m) => `${m.title} ${m.percentage}%`).join(', ')
  return (
    <div role="img" aria-label={`My marks: ${summary}`}>
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={rows} margin={{ top: 22, right: 8, left: -14, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis
            dataKey="place"
            {...axis}
            minTickGap={14}
            tickFormatter={(place: number) => shortDate(rows[place].date)}
          />
          <YAxis {...axis} domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} unit="%" />
          <Tooltip content={<MarkBox />} cursor={{ fill: 'var(--surface-2)' }} />
          <Bar dataKey="percentage" radius={[4, 4, 0, 0]} maxBarSize={28} minPointSize={3}>
            {rows.length <= 10 ? (
              <LabelList
                dataKey="percentage"
                position="top"
                fill="var(--text)"
                fontSize={12}
                formatter={(value) => `${Math.round(Number(value))}%`}
              />
            ) : null}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
