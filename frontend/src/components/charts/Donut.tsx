import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { ChartTooltip } from './ChartParts'
import { chartColors } from './chartStyle'

/** Parts of a whole (5 or fewer). Example: <Donut data={[{ name: 'Students', value: 120 }]} centerLabel="users" /> */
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
      <DonutLegend data={data} unit={unit} />
    </div>
  )
}

/** The names and numbers next to the ring. */
function DonutLegend({ data, unit }: { data: { name: string; value: number }[]; unit: string | undefined }) {
  return (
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
  )
}
