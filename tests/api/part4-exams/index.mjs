import { addQuestions } from './add-questions.mjs'
import { reviewQuestions } from './review-questions.mjs'
import { buildExam } from './build-exam.mjs'
import { scheduleExam } from './schedule-exam.mjs'
import { startExam } from './start-exam.mjs'
import { answerExam } from './answer-exam.mjs'
import { markExam } from './mark-exam.mjs'
import { releaseResult } from './release-result.mjs'
import { examReports } from './exam-reports.mjs'
import { changeExam } from './change-exam.mjs'

/** Part 4: questions, exams, marking and results. The steps must run in this order. */
export async function part4() {
  await addQuestions()
  await reviewQuestions()
  await buildExam()
  await scheduleExam()
  await startExam()
  await answerExam()
  await markExam()
  await releaseResult()
  await examReports()
  await changeExam()
}
