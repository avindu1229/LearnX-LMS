import { useApi } from '../../../lib/useApi'
import { packagesApi } from '../api/packagesApi'
import { Choices } from '../shared/Choices'

/** What WhoCanJoin needs. The value 0 means every student of the course. */
type WhoCanJoinProps = { courseId: number; value: number; onChange: (classId: number) => void }

/** Choose the class of a live class, or every student. */
export function WhoCanJoin({ courseId, value, onChange }: WhoCanJoinProps) {
  const classes = useApi(() => packagesApi.packages(courseId), [courseId])
  const options = (classes.data ?? []).map((item) => ({ value: item.id, label: item.name }))
  return (
    <Choices
      label="Who can join?"
      value={value}
      options={[{ value: 0, label: 'Every student' }, ...options]}
      onChange={onChange}
    />
  )
}
