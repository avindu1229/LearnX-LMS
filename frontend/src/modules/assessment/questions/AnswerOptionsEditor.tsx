import { Plus, Trash2 } from 'lucide-react'
import { Button } from '../../../components/Button'
import type { QuestionInput } from '../api/questionsApi'

/** The answer options of a multiple choice question. */
export function AnswerOptionsEditor({
  values,
  change,
}: {
  values: QuestionInput
  change: (patch: Partial<QuestionInput>) => void
}) {
  return (
    <div className="stack-sm">
      <strong className="small">Options (tick the correct one)</strong>
      {values.options!.map((o, i) => (
        <div key={i} className="row">
          <input
            type="radio"
            name="correct"
            aria-label={`Option ${i + 1} is correct`}
            checked={o.isCorrect}
            onChange={() =>
              change({ options: values.options!.map((x, j) => ({ ...x, isCorrect: j === i })) })
            }
          />
          <input
            className="input"
            style={{ flex: 1 }}
            placeholder={`Option ${i + 1}`}
            value={o.text}
            maxLength={500}
            onChange={(e) =>
              change({
                options: values.options!.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)),
              })
            }
          />
          {values.options!.length > 2 ? (
            <Button
              type="button"
              variant="ghost"
              className="btn-sm"
              aria-label="Remove option"
              onClick={() => change({ options: values.options!.filter((_, j) => j !== i) })}
            >
              <Trash2 size={14} />
            </Button>
          ) : null}
        </div>
      ))}
      {values.options!.length < 6 ? (
        <div>
          <Button
            type="button"
            variant="secondary"
            className="btn-sm"
            onClick={() => change({ options: [...values.options!, { text: '', isCorrect: false }] })}
          >
            <Plus size={14} /> Add option
          </Button>
        </div>
      ) : null}
    </div>
  )
}
