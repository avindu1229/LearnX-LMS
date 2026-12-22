import { FileText } from 'lucide-react'
import { Link } from 'react-router'
import { Card, EmptyState, Loader, PageHeader } from '../../../components/ui'
import { Stagger, StaggerItem } from '../../../components/motion'
import { useApi } from '../../../lib/useApi'
import { coursesApi } from '../api'
import { CourseCard } from '../MyCoursesPage'

/** Lecturer shortcut: pick a course to manage its topics and materials. */
export function LecturerMaterialsPage() {
  const state = useApi(coursesApi.mine, [])
  return (
    <>
      <PageHeader
        title="Topics & materials"
        subtitle="Choose a course to add topics, upload files, write notes and publish them to students."
      />
      <Loader state={state}>
        {(courses) =>
          courses.length === 0 ? (
            <Card>
              <EmptyState title="No courses yet" icon={FileText}>
                Create a course on <Link to="/courses">My courses</Link> first.
              </EmptyState>
            </Card>
          ) : (
            <Stagger className="grid-3">
              {courses.map((c) => (
                <StaggerItem key={c.id}>
                  <CourseCard c={c} to={`/courses/${c.id}`} />
                </StaggerItem>
              ))}
            </Stagger>
          )
        }
      </Loader>
    </>
  )
}
