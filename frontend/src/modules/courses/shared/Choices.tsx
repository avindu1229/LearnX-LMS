import type { ReactNode } from 'react'

/** One thing you can choose. `hint` is a short extra text. */
export type Choice<T> = { value: T; label: ReactNode; hint?: string }

/** A question with a few answers as buttons. All answers are visible, so it is quicker than a drop-down list. */
export function Choices<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: Choice<T>[]
  onChange: (value: T) => void
}) {
  return (
    <div className="choices" role="group" aria-label={label}>
      <span className="choices-label">{label}</span>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={`chip ${option.value === value ? 'on' : ''}`}
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
          {option.hint ? <small>{option.hint}</small> : null}
        </button>
      ))}
    </div>
  )
}
