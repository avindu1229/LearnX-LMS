import { UserCheck } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { Alert, EmptyState } from '../../../components/Messages'
import { FadeIn } from '../../../components/motion/FadeIn'
import { PageHeader } from '../../../components/PageHeader'
import { useApi } from '../../../lib/useApi'
import { usersApi } from '../api/usersApi'
import { ApplicationCard } from './ApplicationCard'

/** Lecturers who applied for an account. The admin approves or rejects them here. */
export function LecturerApprovalsPage() {
  const state = useApi(usersApi.pendingLecturers, [])
  const [message, setMessage] = useState<string | null>(null)

  // Shows what happened, and loads the list again without this lecturer.
  const onReviewed = (text: string) => {
    setMessage(text)
    state.reload()
  }

  return (
    <>
      <PageHeader
        title="Lecturer approvals"
        subtitle="Check each application, then approve or reject it. The lecturer gets the answer by email."
        actions={
          <Link className="btn btn-secondary" to="/admin/lecturers/new">
            Create lecturer
          </Link>
        }
      />
      {message ? <Alert kind="success">{message}</Alert> : null}
      <Loader state={state}>
        {(items) =>
          items.length === 0 ? (
            <Card>
              <EmptyState title="No pending applications" icon={UserCheck}>
                New lecturer applications appear here. Accounts you create yourself are active straight away.
              </EmptyState>
            </Card>
          ) : (
            <div className="grid-2">
              {items.map((lecturer, i) => (
                <FadeIn key={lecturer.id} delay={Math.min(i, 6) * 0.06}>
                  <ApplicationCard lecturer={lecturer} onReviewed={onReviewed} />
                </FadeIn>
              ))}
            </div>
          )
        }
      </Loader>
    </>
  )
}
