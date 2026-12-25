import { Link } from 'react-router'
import type { Heatmap } from '../api/classApi'
import { statusLabel } from '../shared/progressLabels'
import { toneOf } from '../shared/TopicBadges'
import '../styles/heatmap.css'
import { type HeatRow, topicNumbers } from './heatNumbers'

/** What HeatTable needs. `rows` are the students in the order to show. */
type HeatTableProps = { heatmap: Heatmap; rows: HeatRow[]; cid: number }

/** Students in rows and topics in columns. The first row is the whole class. */
export function HeatTable({ heatmap, rows, cid }: HeatTableProps) {
  const numbers = topicNumbers(heatmap)
  return (
    <div className="heat-scroll">
      <table className="topic-heat">
        <thead>
          <tr>
            <th scope="col">Student</th>
            {heatmap.topics.map((topic) => (
              <th key={topic.id} scope="col">
                {topic.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr className="heat-class">
            <th scope="row">Class average</th>
            {heatmap.topics.map((topic) => (
              <td key={topic.id}>{percentText(numbers.find((n) => n.id === topic.id)?.average)}</td>
            ))}
          </tr>
          {rows.map((row) => (
            <StudentRow key={row.studentId} row={row} heatmap={heatmap} cid={cid} />
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** One student: a coloured cell for every topic. */
function StudentRow({ row, heatmap, cid }: { row: HeatRow; heatmap: Heatmap; cid: number }) {
  return (
    <tr>
      <th scope="row">
        <Link to={`/lecturer/student-insights?course=${cid}&student=${row.studentId}`}>{row.fullName}</Link>
      </th>
      {row.cells.map((cell) => {
        const topic = heatmap.topics.find((t) => t.id === cell.topicId)?.name
        const level = cell.status ? statusLabel[cell.status] : 'No result'
        return (
          <td key={cell.topicId} className={toneOf(cell.status)} title={`${row.fullName}, ${topic}: ${level}`}>
            {percentText(cell.percentage)}
          </td>
        )
      })}
    </tr>
  )
}

/** "67%", or a dash when there is no result. */
const percentText = (value?: number | null) => (value == null ? '–' : `${Math.round(value)}%`)
