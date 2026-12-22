import type { Dispatch, SetStateAction } from 'react'
import { Card } from '../../../components/Card'
import { SelectField, TextField } from '../../../components/FormFields'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import { Pagination } from '../../../components/Pagination'
import type { ApiState } from '../../../lib/useApi'
import type { CourseSummary } from '../api/coursesApi'
import type { Paged } from '../api/sharedTypes'
import { CourseTable } from './CourseTable'

/** What CoursesCard needs. */
type CoursesCardProps = {
  search: string
  setSearch: Dispatch<SetStateAction<string>>
  setPage: Dispatch<SetStateAction<number>>
  status: string
  setStatus: Dispatch<SetStateAction<string>>
  courses: ApiState<Paged<CourseSummary>>
}

/** All courses, with search. */
export function CoursesCard({ search, setSearch, setPage, status, setStatus, courses }: CoursesCardProps) {
  return (
    <Card title="All courses">
      <CourseFilters
        search={search}
        setSearch={setSearch}
        setPage={setPage}
        status={status}
        setStatus={setStatus}
      />
      <Loader state={courses}>
        {(p) =>
          p.items.length === 0 ? (
            <EmptyState title="No courses found" />
          ) : (
            <>
              <CourseTable coursePage={p} />
              <Pagination page={p.page} pageSize={p.pageSize} total={p.total} onPage={setPage} />
            </>
          )
        }
      </Loader>
    </Card>
  )
}

/** What CourseFilters needs. */
type CourseFiltersProps = {
  search: string
  setSearch: Dispatch<SetStateAction<string>>
  setPage: Dispatch<SetStateAction<number>>
  status: string
  setStatus: Dispatch<SetStateAction<string>>
}

/** Search the courses by name and status. */
function CourseFilters({ search, setSearch, setPage, status, setStatus }: CourseFiltersProps) {
  return (
    <div className="toolbar">
      <TextField
        label="Search"
        name="search"
        placeholder="Title or code"
        value={search}
        onChange={(e) => {
          setSearch(e.target.value)
          setPage(1)
        }}
      />
      <SelectField
        label="Status"
        value={status}
        onChange={(e) => {
          setStatus(e.target.value)
          setPage(1)
        }}
      >
        <option value="">All</option>
        <option value="DRAFT">Draft</option>
        <option value="PUBLISHED">Published</option>
        <option value="ARCHIVED">Archived</option>
      </SelectField>
    </div>
  )
}
