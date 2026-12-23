import { TextField } from '../../../components/FormFields'
import { useApi } from '../../../lib/useApi'
import { packagesApi } from '../api/packagesApi'
import { Choices } from '../shared/Choices'

/** What TopicMonthFields needs. The package 0 means no month. */
type TopicMonthFieldsProps = {
  courseId: number
  packageId: number
  setPackageId: (id: number) => void
  period: string
  setPeriod: (period: string) => void
}

/** Choose the package and the month of a topic. */
export function TopicMonthFields(props: TopicMonthFieldsProps) {
  const { courseId, packageId, setPackageId, period, setPeriod } = props
  const packages = useApi(() => packagesApi.packages(courseId), [courseId])
  const options = (packages.data ?? []).map((p) => ({ value: p.id, label: p.name }))
  return (
    <>
      <Choices
        label="Who can open it?"
        value={packageId}
        options={[{ value: 0, label: 'Every student' }, ...options]}
        onChange={setPackageId}
      />
      {packageId ? (
        <TextField
          label="Month"
          name="period"
          type="month"
          required
          hint="Only students who have this month can open the topic."
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
        />
      ) : null}
    </>
  )
}
