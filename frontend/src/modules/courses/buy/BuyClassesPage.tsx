import { ShoppingCart, Store } from 'lucide-react'
import { Link } from 'react-router'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import { Stagger, StaggerItem } from '../../../components/motion/Stagger'
import { PageHeader } from '../../../components/PageHeader'
import { useApi } from '../../../lib/useApi'
import { type ClassWithCourse, monthsApi } from '../api/monthsApi'
import { BuySubjectCard } from './BuySubjectCard'

/** Puts the classes of the same course (Physics) together. */
function bySubject(list: ClassWithCourse[]) {
  const groups = new Map<number, ClassWithCourse[]>()
  for (const item of list) {
    const id = item.course.subject.id
    groups.set(id, [...(groups.get(id) ?? []), item])
  }
  return [...groups.values()]
}

/** Student: every course with its classes. First choose the course, then the lecturer and the class. */
export function BuyClassesPage() {
  const state = useApi(monthsApi.browse, [])
  return (
    <>
      <PageHeader
        title="Buy classes"
        subtitle="Choose a course. Then choose a lecturer, a class and a month."
        actions={
          <Link className="btn btn-secondary" to="/student/cart">
            <ShoppingCart size={16} /> My cart
          </Link>
        }
      />
      <Loader state={state}>
        {(list) =>
          list.length === 0 ? (
            <Card>
              <EmptyState title="No classes yet" icon={Store}>
                New classes show up here when a lecturer publishes them.
              </EmptyState>
            </Card>
          ) : (
            <Stagger className="course-grid">
              {bySubject(list).map((items) => (
                <StaggerItem key={items[0].course.subject.id}>
                  <BuySubjectCard items={items} />
                </StaggerItem>
              ))}
            </Stagger>
          )
        }
      </Loader>
    </>
  )
}
