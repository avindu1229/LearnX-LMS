import { BookOpen } from 'lucide-react'
import { Link } from 'react-router'
import type { TopicDetail } from '../api/progressApi'
import '../styles/topics.css'

/** My last mistakes, and the materials that help. */
export function TopicHelp({ topic }: { topic: TopicDetail }) {
  return (
    <div className="m4-split even">
      {topic.recentMistakes.length ? (
        <div>
          <h3>Recent mistakes</h3>
          <ul className="small">
            {topic.recentMistakes.map((m) => (
              <li key={`${m.questionId}${m.date}`}>
                {m.text} <span className="muted">({m.examTitle})</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {topic.resources.length ? (
        <div>
          <h3>Study this next</h3>
          <div className="tip-links mt">
            {topic.resources.map((r) => (
              <Link key={`${r.kind}${r.id}`} to={r.link}>
                <BookOpen size={15} /> {r.title}
              </Link>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  )
}
