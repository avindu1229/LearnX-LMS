import type { Mark } from '../api/marksApi'
import '../styles/marks.css'
import { averageOf } from './markKinds'

/** Three small numbers above a chart: the average, the best and the newest mark. */
export function MarkNumbers({ marks }: { marks: Mark[] }) {
  const numbers = [
    { label: 'Average', value: averageOf(marks) },
    { label: 'Best', value: Math.round(Math.max(...marks.map((mark) => mark.percentage))) },
    { label: 'Latest', value: Math.round(marks[marks.length - 1].percentage) },
  ]
  return (
    <div className="mark-numbers">
      {numbers.map((number) => (
        <div key={number.label}>
          <small>{number.label}</small>
          <strong>{number.value}%</strong>
        </div>
      ))}
    </div>
  )
}
