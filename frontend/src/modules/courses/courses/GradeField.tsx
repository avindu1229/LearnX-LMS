import { SelectField } from '../../../components/FormFields'

/** School grades 1 to 13. */
const grades = Array.from({ length: 13 }, (_, i) => i + 1)

/** What GradeField needs. The value 0 means every grade. */
type GradeFieldProps = { value: number; onChange: (e: { target: { value: string } }) => void }

/** Choose the school grade of a course. */
export function GradeField({ value, onChange }: GradeFieldProps) {
  return (
    <SelectField label="Grade" name="grade" value={value} onChange={onChange}>
      <option value={0}>Every grade</option>
      {grades.map((g) => (
        <option key={g} value={g}>
          Grade {g}
        </option>
      ))}
    </SelectField>
  )
}
