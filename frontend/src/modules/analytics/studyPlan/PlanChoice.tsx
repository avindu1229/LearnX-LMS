/** What PlanChoice needs. `unit` is the word after the number. */
type PlanChoiceProps = {
  label: string
  unit: string
  options: number[]
  value: number
  onChange: (value: number) => void
}

/** A question with a few numbers to choose from. */
export function PlanChoice({ label, unit, options, value, onChange }: PlanChoiceProps) {
  return (
    <div className="stack-sm">
      <strong>{label}</strong>
      <div className="choices" role="group" aria-label={label}>
        {options.map((option) => (
          <button
            key={option}
            type="button"
            className={`chip ${option === value ? 'on' : ''}`}
            aria-pressed={option === value}
            onClick={() => onChange(option)}
          >
            {option} {unit}
          </button>
        ))}
      </div>
    </div>
  )
}
