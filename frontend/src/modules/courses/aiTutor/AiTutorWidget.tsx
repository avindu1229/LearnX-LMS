import { ChevronRight, Sparkles } from 'lucide-react'
import { Link } from 'react-router'
import { Card } from '../../../components/Card'
import { useApi } from '../../../lib/useApi'
import { tutorApi } from '../api/tutorApi'

/** Student dashboard teaser for the AI tutor (violet = AI). */
export function AiTutorWidget() {
  const prompts = [
    'Explain this week’s lesson simply',
    'Quiz me on my weak topic',
    'මේ පාඩම සිංහලෙන් පැහැදිලි කරන්න',
  ]
  const usage = useApi(tutorApi.usage, [])
  return (
    <Card
      title="AI tutor"
      icon={Sparkles}
      ai
      actions={
        usage.data ? (
          <span className="badge badge-violet">
            {usage.data.dailyLimit - usage.data.usedToday} left today
          </span>
        ) : null
      }
    >
      <p className="muted" style={{ marginBottom: '0.75rem' }}>
        Ask questions about your course materials, in English, Sinhala or Singlish.
      </p>
      <div className="list" style={{ gap: '0.4rem' }}>
        {prompts.map((p) => (
          <Link
            key={p}
            to={`/ai-tutor?q=${encodeURIComponent(p)}`}
            className="course-item"
            style={{ gridTemplateColumns: '1fr auto', color: 'var(--text)', textDecoration: 'none' }}
          >
            <span>{p}</span>
            <ChevronRight size={16} color="var(--ai)" />
          </Link>
        ))}
      </div>
    </Card>
  )
}
