import { SelectField, TextField } from '../../../components/FormFields'
import { useApi } from '../../../lib/useApi'
import { packagesApi } from '../api/packagesApi'
import { Choices } from '../shared/Choices'

/** What to open for the student. The package 0 means the whole course. */
export type OpenChoice = { packageId: number; period: string }

/** What OpenWhat needs. */
type OpenWhatProps = { courseId: number; value: OpenChoice; onChange: (value: OpenChoice) => void }

/** The admin chooses: open the whole course, or one month of one package. */
export function OpenWhat({ courseId, value, onChange }: OpenWhatProps) {
  const packages = useApi(() => packagesApi.packages(courseId), [courseId])
  const list = packages.data ?? []
  const oneMonth = value.packageId > 0
  return (
    <>
      <Choices
        label="What to open"
        value={oneMonth ? 'month' : 'course'}
        options={[
          { value: 'course', label: 'The whole course' },
          { value: 'month', label: 'One month' },
        ]}
        onChange={(what) => onChange({ ...value, packageId: what === 'month' ? (list[0]?.id ?? 0) : 0 })}
      />
      {oneMonth ? (
        <div className="form-row">
          <SelectField
            label="Package"
            name="packageId"
            value={value.packageId}
            onChange={(e) => onChange({ ...value, packageId: Number(e.target.value) })}
          >
            {list.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </SelectField>
          <TextField
            label="Month"
            name="period"
            type="month"
            required
            value={value.period}
            onChange={(e) => onChange({ ...value, period: e.target.value })}
          />
        </div>
      ) : null}
    </>
  )
}
