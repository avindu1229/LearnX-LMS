import {
  type InputHTMLAttributes,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
  useId,
} from 'react'

/** What every form field can have. */
interface FieldProps {
  label: string
  hint?: string
  error?: string
}

/* Every field makes its own id with useId. So a click on a label always goes to the right box. */

/** A label with a one-line text box. */
export function TextField({
  label,
  hint,
  error,
  id,
  ...props
}: FieldProps & InputHTMLAttributes<HTMLInputElement>) {
  const ownId = useId()
  const fieldId = id ?? ownId
  return (
    <div className="field">
      <label htmlFor={fieldId}>
        {label}
        {props.required ? <span className="required"> *</span> : null}
      </label>
      <input id={fieldId} aria-invalid={!!error} {...props} />
      {error ? (
        <small className="field-error">{error}</small>
      ) : hint ? (
        <small className="hint">{hint}</small>
      ) : null}
    </div>
  )
}

/** A label with a big text box. */
export function TextArea({
  label,
  hint,
  error,
  id,
  ...props
}: FieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const ownId = useId()
  const fieldId = id ?? ownId
  return (
    <div className="field">
      <label htmlFor={fieldId}>
        {label}
        {props.required ? <span className="required"> *</span> : null}
      </label>
      <textarea id={fieldId} aria-invalid={!!error} {...props} />
      {error ? (
        <small className="field-error">{error}</small>
      ) : hint ? (
        <small className="hint">{hint}</small>
      ) : null}
    </div>
  )
}

/** A label with a drop-down list. */
export function SelectField({
  label,
  hint,
  error,
  id,
  children,
  ...props
}: FieldProps & SelectHTMLAttributes<HTMLSelectElement>) {
  const ownId = useId()
  const fieldId = id ?? ownId
  return (
    <div className="field">
      <label htmlFor={fieldId}>
        {label}
        {props.required ? <span className="required"> *</span> : null}
      </label>
      <select id={fieldId} {...props}>
        {children}
      </select>
      {error ? (
        <small className="field-error">{error}</small>
      ) : hint ? (
        <small className="hint">{hint}</small>
      ) : null}
    </div>
  )
}
