import { Choices } from '../shared/Choices'
import { LanguageChoices } from '../shared/LanguageChoices'
import { countChoices, levelChoices, type PracticeOptions, typeChoices } from './practiceOptions'

/** The kind of questions, how hard, how many, and the language. */
export function PracticeOptionsRow({
  options,
  setOptions,
}: {
  options: PracticeOptions
  setOptions: (options: PracticeOptions) => void
}) {
  /** Changes one option and keeps the others. */
  const change = (part: Partial<PracticeOptions>) => setOptions({ ...options, ...part })
  return (
    <div className="stack">
      <Choices
        label="Type"
        value={options.questionType}
        options={typeChoices}
        onChange={(questionType) => change({ questionType })}
      />
      <Choices
        label="Level"
        value={options.difficulty}
        options={levelChoices}
        onChange={(difficulty) => change({ difficulty })}
      />
      <Choices
        label="Questions"
        value={options.count}
        options={countChoices}
        onChange={(count) => change({ count })}
      />
      <LanguageChoices value={options.language} onChange={(language) => change({ language })} />
    </div>
  )
}
