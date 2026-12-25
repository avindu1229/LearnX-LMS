import { BookOpenCheck, ExternalLink } from 'lucide-react'
import { Link } from 'react-router'
import type { Source } from '../api/tutorApi'

/** The notes that the AI used for its answer. Click a number to read the text. */
export function SourceList({ sources, courseId }: { sources: Source[]; courseId: number }) {
  return (
    <div className="sources">
      <span className="small muted row">
        <BookOpenCheck size={14} /> From your lessons
      </span>
      {sources.map((source, i) => (
        <details key={source.sectionId} className="source">
          <summary>
            <span className="source-number">{i + 1}</span>
            {source.materialTitle}
            {source.pageNumber ? `, page ${source.pageNumber}` : ''}
          </summary>
          <p>{source.snippet}</p>
          <Link to={`/courses/${source.courseId ?? courseId}?material=${source.materialId}`}>
            Open the material <ExternalLink size={12} />
          </Link>
        </details>
      ))}
    </div>
  )
}
