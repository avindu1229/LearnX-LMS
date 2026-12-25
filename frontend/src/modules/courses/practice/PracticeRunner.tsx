import { ArrowLeft, ArrowRight, X } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { Button } from '../../../components/Button'
import type { PracticeSet } from '../api/practiceApi'
import { AnswerInput } from './AnswerInput'
import { PracticeResultView } from './PracticeResultView'
import { QuestionSteps } from './QuestionSteps'
import { hasAnswer, usePracticeAnswers } from './usePracticeAnswers'

/** One practice: one question on the screen at a time, then the result. */
export function PracticeRunner({ set, onClose }: { set: PracticeSet; onClose: () => void }) {
  const { answers, setAnswer, result, busy, check } = usePracticeAnswers(set)
  const [index, setIndex] = useState(0)
  if (result) return <PracticeResultView set={set} answers={answers} result={result} onClose={onClose} />

  const question = set.questions[index]
  const last = index === set.questions.length - 1
  const missing = set.questions.filter((q) => !hasAnswer(answers[q.id])).length
  return (
    <section className="card quiz">
      <div className="row-between">
        <strong>{set.topicName}</strong>
        <Button variant="ghost" className="btn-sm" onClick={onClose}>
          <X size={15} /> Stop
        </Button>
      </div>
      <QuestionSteps questions={set.questions} answers={answers} index={index} onGo={setIndex} />
      <motion.div
        key={question.id}
        className="quiz-question"
        initial={{ opacity: 0, x: 24 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.25 }}
      >
        <span className="muted small">
          Question {index + 1} of {set.questions.length}
        </span>
        <h2>{question.text}</h2>
        <AnswerInput
          question={question}
          answer={answers[question.id] ?? {}}
          onAnswer={(answer) => setAnswer(question.id, answer)}
        />
      </motion.div>
      {last && missing > 0 ? <p className="muted small">{missing} without an answer yet.</p> : null}
      <div className="row-between">
        <Button variant="secondary" disabled={index === 0} onClick={() => setIndex(index - 1)}>
          <ArrowLeft size={16} /> Back
        </Button>
        {last ? (
          <Button loading={busy} onClick={check}>
            Check my answers
          </Button>
        ) : (
          <Button onClick={() => setIndex(index + 1)}>
            Next <ArrowRight size={16} />
          </Button>
        )}
      </div>
    </section>
  )
}
