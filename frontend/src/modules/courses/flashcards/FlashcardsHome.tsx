import { Layers, Play, Plus } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import { Modal } from '../../../components/Modal'
import { Stagger } from '../../../components/motion/Stagger'
import { useApi } from '../../../lib/useApi'
import type { CourseSummary } from '../api/coursesApi'
import { flashcardsApi } from '../api/flashcardsApi'
import { CourseChoices } from '../shared/CourseChoices'
import { BannerNumber, StudyBanner } from '../shared/StudyBanner'
import { NewSetForm } from './NewSetForm'
import { SetCard } from './SetCard'

/** What FlashcardsHome needs. */
type FlashcardsHomeProps = {
  courses: CourseSummary[]
  courseId: number
  onCourse: (courseId: number) => void
  lecturer: boolean
  onOpen: (setId: number) => void
  onToday: () => void
}

/** The banner with the cards of today, and all sets of one course. */
export function FlashcardsHome({
  courses,
  courseId,
  onCourse,
  lecturer,
  onOpen,
  onToday,
}: FlashcardsHomeProps) {
  const sets = useApi(() => flashcardsApi.flashcardSets(courseId), [courseId])
  const [creating, setCreating] = useState(false)
  const due = (sets.data ?? []).reduce((sum, set) => sum + set.dueCount, 0)
  const drafts = (sets.data ?? []).filter((set) => set.status === 'DRAFT').length
  return (
    <>
      <StudyBanner
        art="cards"
        title="Flashcards"
        subtitle={
          lecturer
            ? 'Let AI write the cards. You check them, change them, and publish them to your class.'
            : 'Learn a little every day. Cards you forget come back soon, cards you know come back later.'
        }
        actions={
          <>
            {!lecturer && due > 0 ? (
              <Button onClick={onToday}>
                <Play size={16} /> Study today’s cards
              </Button>
            ) : null}
            <Button variant="secondary" onClick={() => setCreating(true)}>
              <Plus size={16} /> New set
            </Button>
          </>
        }
        side={
          <BannerNumber
            value={lecturer ? drafts : due}
            label={lecturer ? 'drafts to check' : 'cards for today'}
          />
        }
      />
      <CourseChoices courses={courses} value={courseId} onChange={onCourse} />
      <Loader state={sets}>
        {(list) =>
          list.length === 0 ? (
            <Card>
              <EmptyState title="No flashcards in this course yet" icon={Layers}>
                Click “New set”. The AI can write the cards from the course materials.
              </EmptyState>
            </Card>
          ) : (
            <Stagger key={courseId} className="deck-grid">
              {list.map((set) => (
                <SetCard key={set.id} set={set} lecturer={lecturer} onOpen={() => onOpen(set.id)} />
              ))}
            </Stagger>
          )
        }
      </Loader>
      <Modal open={creating} title="New flashcard set" onClose={() => setCreating(false)} wide>
        <NewSetForm courseId={courseId} onCreated={(set) => onOpen(set.id)} />
      </Modal>
    </>
  )
}
