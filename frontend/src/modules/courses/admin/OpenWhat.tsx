import { SelectField, TextField } from '../../../components/FormFields'
import { useApi } from '../../../lib/useApi'
import { packagesApi } from '../api/packagesApi'
import { Choices } from '../shared/Choices'

/** What to open for the student: one month or the whole course. The class 0 means all classes. */
export type OpenChoice = { what: 'month' | 'course'; packageId: number; period: string }

/** The start of the form: this month, in all classes. */
export const thisMonth = (): OpenChoice => {
  const now = new Date()
  const period = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  return { what: 'month', packageId: 0, period }
}

/** What OpenWhat needs. */
type OpenWhatProps = { courseId: number; value: OpenChoice; onChange: (value: OpenChoice) => void }

/** The admin chooses: one month of the course, or the whole course. */
export function OpenWhat({ courseId, value, onChange }: OpenWhatProps) {
  const packages = useApi(() => packagesApi.packages(courseId), [courseId])
  return (
    <>
      <Choices
        label="What to open"
        value={value.what}
        options={[
          { value: 'month', label: 'One month' },
          { value: 'course', label: 'The whole course' },
        ]}
        onChange={(what) => onChange({ ...value, what })}
      />
      {value.what === 'month' ? (
        <div className="form-row">
          <TextField
            label="Month"
            name="period"
            type="month"
            required
            value={value.period}
            onChange={(e) => onChange({ ...value, period: e.target.value })}
          />
          <SelectField
            label="Class"
            name="packageId"
            value={value.packageId}
            onChange={(e) => onChange({ ...value, packageId: Number(e.target.value) })}
          >
            <option value={0}>All classes</option>
            {(packages.data ?? []).map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </SelectField>
        </div>
      ) : null}
    </>
  )
}
