import { BookOpen } from 'lucide-react'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import { Stagger, StaggerItem } from '../../../components/motion/Stagger'
import { PageHeader } from '../../../components/PageHeader'
import { useApi } from '../../../lib/useApi'
import { monthsApi } from '../api/monthsApi'
import { ClassCard } from './ClassCard'

/** Lecturer: every class I teach, from all my courses, as cards. */
export function MyClassesPage() {
  const state = useApi(monthsApi.myClasses, [])
  return (
    <>
      <PageHeader
        title="My classes"
        subtitle="Open a class, choose a month, and add its tutes, papers, recordings and live classes."
      />
      <Loader state={state}>
        {(list) =>
          list.length === 0 ? (
            <Card>
              <EmptyState title="No classes yet" icon={BookOpen}>
                An admin assigns you to a course and adds your classes. Then they show up here.
              </EmptyState>
            </Card>
          ) : (
            <Stagger className="course-grid">
              {list.map((item) => (
                <StaggerItem key={item.class.id}>
                  <ClassCard item={item.class} course={item.course} />
                </StaggerItem>
              ))}
            </Stagger>
          )
        }
      </Loader>
    </>
  )
}
