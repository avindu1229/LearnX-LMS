import { Layers, Plus } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { useCurrentUser } from '../../../app/AuthContext'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { SelectField } from '../../../components/FormFields'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import { Stagger } from '../../../components/motion/Stagger'
import { PageHeader } from '../../../components/PageHeader'
import { useApi } from '../../../lib/useApi'
import { coursesApi } from '../api/coursesApi'
import { flashcardsApi } from '../api/flashcardsApi'
import { NewSetModal } from './NewSetModal'
import { OpenSetModal } from './OpenSetModal'
import { SetCard } from './SetCard'

/**
 * Students: their own flashcards plus the sets lecturers shared, with spaced review.
 * Lecturers: AI drafts they review, edit and publish to the class.
 */
export function FlashcardsPage() {
  const user = useCurrentUser()
  const lecturer = user.role === 'lecturer'
  const [params, setParams] = useSearchParams()
  const courses = useApi(coursesApi.mine, [])
  const [courseId, setCourseId] = useState(Number(params.get('course')) || 0)
  const cid = courseId || courses.data?.[0]?.id || 0
  const sets = useApi(() => (cid ? flashcardsApi.flashcardSets(cid) : Promise.resolve([])), [cid])
  const [creating, setCreating] = useState(false)
  const openId = params.get('set') ? Number(params.get('set')) : null

  return (
    <>
      <PageHeader
        title={lecturer ? 'AI flashcards' : 'Flashcards'}
        subtitle={
          lecturer
            ? 'Generate flashcards with AI, review and edit them, then publish them to your students.'
            : 'Smart revision cards. Cards you find hard come back sooner.'
        }
        actions={
          cid ? (
            <Button variant="ai" onClick={() => setCreating(true)}>
              <Plus size={16} /> New set
            </Button>
          ) : null
        }
      />
      <div className="row" style={{ marginBottom: '1rem' }}>
        <SelectField label="Course" value={cid} onChange={(e) => setCourseId(Number(e.target.value))}>
          {(courses.data ?? []).map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </SelectField>
      </div>
      <Loader state={sets}>
        {(list) =>
          list.length === 0 ? (
            <Card>
              <EmptyState title="No flashcards yet" icon={Layers}>
                {cid ? 'Create a set with AI or by hand.' : 'Join a course first.'}
              </EmptyState>
            </Card>
          ) : (
            <Stagger className="grid-3">
              {list.map((s) => (
                <SetCard key={s.id} set={s} setParams={setParams} lecturer={lecturer} />
              ))}
            </Stagger>
          )
        }
      </Loader>
      <NewSetModal
        creating={creating}
        setCreating={setCreating}
        courseId={cid}
        sets={sets}
        setParams={setParams}
      />
      <OpenSetModal openId={openId} setParams={setParams} sets={sets} lecturer={lecturer} />
    </>
  )
}
