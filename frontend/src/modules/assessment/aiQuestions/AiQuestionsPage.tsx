import { useState } from 'react'
import { PageHeader } from '../../../components/PageHeader'
import { useApi } from '../../../lib/useApi'
import { coursesApi } from '../../courses/api/coursesApi'
import type { Difficulty, Lang } from '../../courses/api/sharedTypes'
import { useCoursePick } from '../shared/useCoursePick'
import type { DraftRequest } from './DraftOptions'
import { EditDraftModal } from './EditDraftModal'
import { GenerateCard } from './GenerateCard'
import { ReviewDraftsCard } from './ReviewDraftsCard'
import { useAiDrafts } from './useAiDrafts'

/** Lecturer: AI drafts questions from a topic's materials. Every draft must be approved before it can be used. */
export function AiQuestionsPage() {
  const { cid, picker } = useCoursePick()
  const topics = useApi(() => (cid ? coursesApi.topics(cid) : Promise.resolve([])), [cid])
  const [o, setO] = useState<DraftRequest>({
    topicId: 0,
    type: '',
    difficulty: 'MEDIUM' as Difficulty,
    count: 5,
    language: 'EN' as Lang,
    focus: '',
  })
  const tid = o.topicId || topics.data?.[0]?.id || 0
  const { drafts, setDrafts, busy, editing, setEditing, generate, setStatus, approveAll } = useAiDrafts(
    cid,
    o,
    tid,
  )

  return (
    <>
      <PageHeader
        title="AI question generator"
        subtitle="AI writes draft questions from your topic materials. You review each one: nothing reaches students until you approve it."
      />
      <div className="stack">
        <GenerateCard
          picker={picker}
          topicId={tid}
          setRequest={setO}
          request={o}
          topics={topics}
          busy={busy}
          generate={generate}
        />
        {drafts.length > 0 ? (
          <ReviewDraftsCard
            approveAll={approveAll}
            drafts={drafts}
            setStatus={setStatus}
            setEditing={setEditing}
          />
        ) : null}
      </div>
      <EditDraftModal
        editing={editing}
        setEditing={setEditing}
        courseId={cid}
        setDrafts={setDrafts}
        drafts={drafts}
      />
    </>
  )
}
