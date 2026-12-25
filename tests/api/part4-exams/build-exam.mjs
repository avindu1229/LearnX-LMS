import { check } from '../lib/checks.mjs'
import { lecturer, ctx } from '../lib/users.mjs'

/** The lecturer creates an exam and picks the questions. */
export async function buildExam() {
  const c = ctx.courseId
  const { aiDraft, mcq, tf, fb, sa } = ctx

  let r = await lecturer.post(`/courses/${c}/exams`, {
    title: 'Quiz 1: Newton laws',
    examType: 'QUIZ',
    durationMinutes: 1,
    allowedAttempts: 1,
    shuffleQuestions: true,
    shuffleOptions: true,
    passPercentage: 50,
    instructions: 'Answer all questions.',
  })
  check('lecturer creates an exam (DRAFT)', r.status === 201 && r.data.status === 'DRAFT')
  const exam = r.data
  ctx.exam = exam
  if (aiDraft) {
    r = await lecturer.put(`/exams/${exam.id}/questions`, { questions: [{ questionId: aiDraft.id }] })
    check('a DRAFT (unreviewed) question cannot go into an exam (400)', r.status === 400)
  }
  r = await lecturer.put(`/exams/${exam.id}/questions`, {
    questions: [mcq, tf, fb, sa].map((x) => ({ questionId: x.id })),
  })
  check(
    'approved questions are added; total marks = 7',
    r.status === 200 && r.data.questionCount === 4 && Number(r.data.totalMarks) === 7,
    JSON.stringify(r.data),
  )
  r = await lecturer.post(`/exams/${exam.id}/questions/suggest`, {
    count: 3,
    distribution: { EASY: 100, MEDIUM: 0, HARD: 0 },
  })
  check(
    'auto-pick suggests approved questions by difficulty',
    r.status === 200 && r.data.questions.length === 3,
  )
}
