import { check } from '../lib/checks.mjs'
import { lecturer, student, student2, ctx } from '../lib/users.mjs'

/** The exam gets a date, and the student sees it. */
export async function scheduleExam() {
  const { exam } = ctx
  let r = await lecturer.post(`/exams/${exam.id}/schedule`, {
    startsAt: new Date(Date.now() - 60000).toISOString(),
    endsAt: new Date(Date.now() + 600000).toISOString(),
  })
  check('scheduling in the past is rejected (400)', r.status === 400)
  r = await lecturer.post(`/exams/${exam.id}/schedule`, {
    startsAt: new Date(Date.now() + 3000).toISOString(),
    endsAt: new Date(Date.now() + 600000).toISOString(),
  })
  check(
    'exam is scheduled (UPCOMING)',
    r.status === 200 && r.data.status === 'SCHEDULED' && r.data.phase === 'UPCOMING',
    JSON.stringify(r.data),
  )
  r = await lecturer.put(`/exams/${exam.id}`, {
    title: 'Changed',
    examType: 'QUIZ',
    durationMinutes: 5,
    allowedAttempts: 1,
    shuffleQuestions: false,
    shuffleOptions: false,
  })
  check('a scheduled exam cannot be edited (409)', r.status === 409)
  r = await student2.get('/me/exams')
  check(
    'enrolled student sees the upcoming exam',
    r.status === 200 && r.data.some((e) => e.id === exam.id && e.phase === 'UPCOMING' && !e.canStart),
  )
  r = await student2.post(`/exams/${exam.id}/attempts`)
  check('cannot start before the exam opens (409)', r.status === 409)
  r = await student.get(`/me/exams/${exam.id}`)
  check('SECURITY: a student not in the course cannot see the exam (404)', r.status === 404)
  r = await student2.get('/notifications')
  check(
    'students are notified that the exam was scheduled',
    JSON.stringify(r.data).includes('Exam scheduled'),
  )
}
