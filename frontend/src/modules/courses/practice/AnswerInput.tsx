import { TextArea, TextField } from '../../../components/FormFields'
import type { PracticeQuestion } from '../api/practiceApi'
import type { PracticeAnswer } from './usePracticeAnswers'

/** Where the student answers: big buttons to choose from, or a box to type in. */
export function AnswerInput({
  question,
  answer,
  onAnswer,
}: {
  question: PracticeQuestion
  answer: PracticeAnswer
  onAnswer: (answer: PracticeAnswer) => void
}) {
  if (question.type === 'MCQ')
    return (
      <div className="answer-list">
        {(question.options ?? []).map((option, i) => (
          <AnswerButton
            key={option.id}
            letter={'ABCDEFGH'[i]}
            text={option.text}
            on={answer.optionId === option.id}
            onClick={() => onAnswer({ optionId: option.id })}
          />
        ))}
      </div>
    )
  if (question.type === 'TRUE_FALSE')
    return (
      <div className="answer-list two">
        <AnswerButton
          letter="T"
          text="True"
          on={answer.text === 'TRUE'}
          onClick={() => onAnswer({ text: 'TRUE' })}
        />
        <AnswerButton
          letter="F"
          text="False"
          on={answer.text === 'FALSE'}
          onClick={() => onAnswer({ text: 'FALSE' })}
        />
      </div>
    )
  const field = {
    label: 'Your answer',
    name: `answer-${question.id}`,
    maxLength: 1000,
    value: answer.text ?? '',
  }
  return question.type === 'FILL_BLANK' ? (
    <TextField {...field} autoComplete="off" onChange={(e) => onAnswer({ text: e.target.value })} />
  ) : (
    <TextArea {...field} rows={4} onChange={(e) => onAnswer({ text: e.target.value })} />
  )
}

/** One answer to choose. */
function AnswerButton({
  letter,
  text,
  on,
  onClick,
}: {
  letter: string
  text: string
  on: boolean
  onClick: () => void
}) {
  return (
    <button className={`answer ${on ? 'on' : ''}`} aria-pressed={on} onClick={onClick}>
      <span className="answer-letter">{letter}</span>
      {text}
    </button>
  )
}
