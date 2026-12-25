import { Check } from 'lucide-react'

/** One step. `help` says how to do it. */
type NextStep = { done: boolean; name: string; help: string }

/** Steps in a row. Finished steps get a tick, and only the next one shows how to do it. */
export function NextSteps({ steps }: { steps: NextStep[] }) {
  const next = steps.findIndex((step) => !step.done)
  return (
    <ol className="next-steps">
      {steps.map(({ done, name, help }, i) => (
        <li key={name} className={done ? 'done' : i === next ? 'next' : ''}>
          <span className="topic-number">{done ? <Check size={16} aria-label="Done" /> : i + 1}</span>
          <span>
            <strong>{name}</strong>
            {i === next ? <small>{help}</small> : null}
          </span>
        </li>
      ))}
    </ol>
  )
}
