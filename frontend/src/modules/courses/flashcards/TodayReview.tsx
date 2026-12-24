import { ArrowLeft } from 'lucide-react'
import { Button } from '../../../components/Button'
import { Loader } from '../../../components/Loader'
import { useApi } from '../../../lib/useApi'
import { flashcardsApi } from '../api/flashcardsApi'
import { StudyMode } from './StudyMode'

/** All cards of this course that are for today, from every set. At most 30 at a time. */
export function TodayReview({ courseId, onClose }: { courseId: number; onClose: () => void }) {
  const due = useApi(() => flashcardsApi.due(courseId), [courseId])
  return (
    <div className="stack study-page">
      <div>
        <Button variant="ghost" onClick={onClose}>
          <ArrowLeft size={16} /> All flashcards
        </Button>
      </div>
      <h1 className="set-title">Today’s cards</h1>
      <Loader state={due}>{(cards) => <StudyMode cards={cards} onClose={onClose} />}</Loader>
    </div>
  )
}
