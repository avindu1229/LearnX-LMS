import { ArrowRight, FileQuestion, Video } from 'lucide-react'
import { Link } from 'react-router'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import { formatDate } from '../../../lib/format'
import { useApi } from '../../../lib/useApi'
import { type Material, materialsApi } from '../../courses/api/materialsApi'
import { OpenMaterialButton } from '../../courses/materials/OpenMaterialButton'
import { PageHero } from '../shared/PageHero'
import '../styles/paper.css'
import { useTopicPage } from './useTopicPage'

/** Student: the recordings of one topic. The next step is the question bank of the same topic. */
export function RecordingsPage() {
  const { topicId, courseId, search } = useTopicPage()
  const state = useApi(() => materialsApi.materials(courseId, { topicId }), [courseId, topicId])
  return (
    <Loader state={state}>
      {(materials) => {
        const recordings = materials.filter((m) => m.lessonType === 'RECORDING')
        return (
          <>
            <PageHero
              icon={Video}
              page="Recordings"
              title={materials[0]?.topicName ?? 'Recordings of this topic'}
              subtitle="Watch the recording first. Then answer the questions about it."
            >
              <div className="hero-actions">
                <Link className="btn btn-primary" to={`/student/question-bank/${topicId}?${search}`}>
                  <FileQuestion size={16} /> Go to the questions <ArrowRight size={16} />
                </Link>
              </div>
            </PageHero>
            {recordings.length === 0 ? (
              <Card>
                <EmptyState title="No recording for this topic yet" icon={Video}>
                  You can go to the questions now.
                </EmptyState>
              </Card>
            ) : (
              <div className="recordings">
                {recordings.map((m) => (
                  <RecordingCard key={m.id} recording={m} />
                ))}
              </div>
            )}
          </>
        )
      }}
    </Loader>
  )
}

/** One recording. It opens in a new tab, so this page stays open for the next step. */
function RecordingCard({ recording }: { recording: Material }) {
  return (
    <article className="card recording">
      <span className="recording-picture" aria-hidden>
        <Video size={34} />
      </span>
      <h2>{recording.title}</h2>
      <span className="muted small">{formatDate(recording.lessonDate)}</span>
      {recording.description ? <p className="muted">{recording.description}</p> : null}
      <OpenMaterialButton m={recording} />
    </article>
  )
}
