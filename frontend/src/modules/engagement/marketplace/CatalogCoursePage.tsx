import { ListChecks } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import { PageHeader } from '../../../components/PageHeader'
import { useApi } from '../../../lib/useApi'
import { marketplaceApi } from '../api/marketplaceApi'
import type { Payment } from '../api/paymentsApi'
import { CatalogCard } from './CatalogCard'
import { EnrolWindow } from './EnrolWindow'

/** One course of the marketplace, with all its topics. */
export function CatalogCoursePage() {
  const id = Number(useParams().courseId)
  const [order, setOrder] = useState<Payment | null>(null)
  const state = useApi(() => marketplaceApi.catalogCourse(id), [id])
  return (
    <>
      <PageHeader
        title="Course details"
        actions={<Link to="/student/register-courses">Back to the marketplace</Link>}
      />
      <Loader state={state}>
        {({ course, topics }) => (
          <div className="grid-2">
            <CatalogCard course={course} onOrder={setOrder} onChange={state.reload} />
            <Card title="What is in this course" icon={ListChecks}>
              {topics.length === 0 ? (
                <EmptyState title="The lecturer adds the topics soon" icon={ListChecks} />
              ) : (
                <ol>
                  {topics.map((t, i) => (
                    <li key={i}>{t.name}</li>
                  ))}
                </ol>
              )}
            </Card>
          </div>
        )}
      </Loader>
      <EnrolWindow
        order={order}
        onClose={() => {
          setOrder(null)
          state.reload()
        }}
      />
    </>
  )
}
