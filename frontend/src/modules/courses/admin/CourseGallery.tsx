import { useState } from 'react'
import { SelectField, TextField } from '../../../components/FormFields'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import { Stagger, StaggerItem } from '../../../components/motion/Stagger'
import { Pagination } from '../../../components/Pagination'
import { useApi } from '../../../lib/useApi'
import { courseAdminApi } from '../api/courseAdminApi'
import type { CourseSummary } from '../api/coursesApi'
import { AddCourseCard } from '../courses/AddCourseCard'
import { AdminCourseCard } from './AdminCourseCard'

/** What CourseGallery needs. */
type CourseGalleryProps = {
  subjectId?: number
  version: number
  onNew: () => void
  onHide: (course: CourseSummary) => void
  onChanged: () => void
}

/** All courses as cards, with a search box and a status filter. */
export function CourseGallery({ subjectId, version, onNew, onHide, onChanged }: CourseGalleryProps) {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const courses = useApi(
    () => courseAdminApi.adminCourses({ search, status, subjectId, page }),
    [search, status, subjectId, page, version],
  )
  // A new search always starts on page 1.
  const change = (save: (value: string) => void) => (e: { target: { value: string } }) => {
    save(e.target.value)
    setPage(1)
  }
  return (
    <section>
      <div className="toolbar">
        <TextField
          label="Search"
          name="search"
          placeholder="Title or code"
          value={search}
          onChange={change(setSearch)}
        />
        <SelectField label="Status" value={status} onChange={change(setStatus)}>
          <option value="">All</option>
          <option value="PUBLISHED">Published</option>
          <option value="DRAFT">Draft</option>
          <option value="ARCHIVED">Hidden or archived</option>
        </SelectField>
      </div>
      <Loader state={courses}>
        {(p) =>
          p.items.length === 0 && (search || status) ? (
            <EmptyState title="No courses found" />
          ) : (
            <>
              <Stagger className="course-grid">
                <StaggerItem>
                  <AddCourseCard text="Choose the subject, grade and lecturer" onClick={onNew} />
                </StaggerItem>
                {p.items.map((c) => (
                  <StaggerItem key={c.id}>
                    <AdminCourseCard course={c} onHide={() => onHide(c)} onChanged={onChanged} />
                  </StaggerItem>
                ))}
              </Stagger>
              <Pagination page={p.page} pageSize={p.pageSize} total={p.total} onPage={setPage} />
            </>
          )
        }
      </Loader>
    </section>
  )
}
