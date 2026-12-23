import { Link } from 'react-router'
import { Badge } from '../../../components/Badge'
import { formatLkr } from '../../../lib/format'
import type { CourseSummary } from '../api/coursesApi'
import type { Paged } from '../api/sharedTypes'

/** One page of courses. */
export function CourseTable({ coursePage }: { coursePage: Paged<CourseSummary> }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Code</th>
            <th>Course</th>
            <th>Subject</th>
            <th>Lecturer</th>
            <th>Students</th>
            <th>Fee</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {coursePage.items.map((c) => (
            <tr key={c.id}>
              <td className="mono">{c.courseCode}</td>
              <td>
                <Link to={`/courses/${c.id}`}>
                  <strong>{c.title}</strong>
                </Link>
              </td>
              <td>{c.subject.name}</td>
              <td>{c.lecturer.fullName}</td>
              <td>{c.studentCount}</td>
              <td>{formatLkr(c.priceLkr)}</td>
              <td>
                <Badge value={c.status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
