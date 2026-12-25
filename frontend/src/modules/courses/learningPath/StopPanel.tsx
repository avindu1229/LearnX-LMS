import { Hourglass, Layers, ListChecks, Sparkles } from 'lucide-react'
import { motion } from 'motion/react'
import { EmptyState } from '../../../components/Messages'
import { formatDate } from '../../../lib/format'
import { kindIcon, langLabel } from '../materials/materialLook'
import { TopicMonth } from '../shared/TopicMonth'
import { LockedStop } from './LockedStop'
import { isEmpty, isLocked, practiceLink, type Stop } from './nextStep'
import { StopStars } from './StopStars'
import { StopTask } from './StopTask'

/** Everything inside the open topic: read, practise and ask. */
export function StopPanel({
  stop,
  number,
  onOpenMaterial,
}: {
  stop: Stop
  number: number
  onOpenMaterial: (id: number) => void
}) {
  const { topic, progress, materials } = stop
  return (
    <motion.section
      key={topic.id}
      className="card stop-panel"
      initial={{ opacity: 0, x: 16 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div className="row-between">
        <span className="muted small">
          Topic {number} <TopicMonth topic={topic} />
        </span>
        <StopStars stars={progress.stars} size={20} />
      </div>
      <h2>{topic.name}</h2>
      {topic.description ? <p className="muted">{topic.description}</p> : null}
      {isLocked(stop) ? (
        <LockedStop topic={topic} />
      ) : isEmpty(stop) ? (
        <EmptyState title="Coming soon" icon={Hourglass}>
          Your lecturer has not added materials to this topic yet.
        </EmptyState>
      ) : (
        <>
          <h3>
            1. Read and watch <small>{`${progress.doneCount} of ${progress.materialCount} done`}</small>
          </h3>
          {materials.map((m) => (
            <StopTask
              key={m.id}
              icon={kindIcon[m.kind]}
              title={m.title}
              detail={`${langLabel(m.language)} · ${formatDate(m.uploadedAt)}`}
              done={!!m.isCompleted}
              onClick={() => onOpenMaterial(m.id)}
            />
          ))}
          <PractiseTasks stop={stop} />
        </>
      )}
    </motion.section>
  )
}

/** Practice questions, flashcards and a question to the AI. */
function PractiseTasks({ stop }: { stop: Stop }) {
  const { topic, progress } = stop
  const score = progress.bestPractice
  return (
    <>
      <h3>
        2. Practise <small>80% gives you the third star</small>
      </h3>
      <StopTask
        ai
        icon={ListChecks}
        title="AI practice questions"
        detail={score === null ? 'Not started yet' : `Your best score: ${score}%`}
        done={progress.stars.mastered}
        to={practiceLink(stop)}
      />
      <StopTask
        icon={Layers}
        title="Flashcards"
        detail={progress.flashcardSets ? `${progress.flashcardSets} ready to study` : 'Make your first set'}
        to={`/flashcards?course=${topic.courseId}`}
      />
      <h3>3. Still have a question?</h3>
      <StopTask
        ai
        icon={Sparkles}
        title="Ask the AI tutor"
        detail="It knows your lessons and uses your lecturer’s notes"
        to={`/ai-tutor?course=${topic.courseId}&topic=${topic.id}`}
      />
    </>
  )
}
