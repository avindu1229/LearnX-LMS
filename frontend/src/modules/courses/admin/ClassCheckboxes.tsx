import { Check } from 'lucide-react'
import { type PackageKind, packageKinds } from '../api/packagesApi'

/** What ClassCheckboxes needs: the chosen classes. */
type ClassCheckboxesProps = { value: PackageKind[]; onChange: (value: PackageKind[]) => void }

/** Choose one or more classes: theory, revision, paper. */
export function ClassCheckboxes({ value, onChange }: ClassCheckboxesProps) {
  const toggle = (kind: PackageKind) =>
    onChange(value.includes(kind) ? value.filter((k) => k !== kind) : [...value, kind])
  return (
    <div className="choices" role="group" aria-label="Classes">
      <span className="choices-label">Classes</span>
      {packageKinds
        .filter((kind) => kind.value !== 'OTHER')
        .map((kind) => {
          const on = value.includes(kind.value)
          return (
            <button
              key={kind.value}
              type="button"
              className={`chip ${on ? 'on' : ''}`}
              aria-pressed={on}
              onClick={() => toggle(kind.value)}
            >
              {on ? <Check size={14} /> : null} {kind.label}
            </button>
          )
        })}
    </div>
  )
}
