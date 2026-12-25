import { check } from '../lib/checks.mjs'
import { lecturer, student2, ctx } from '../lib/users.mjs'

/** An exam is moved, cancelled or deleted. */
export async function changeExam() {
  const c = ctx.courseId
  const { mcq } = ctx

  let r = await lecturer.post(`/courses/${c}/exams`, {
    title: 'Midterm',
    examType: 'MIDTERM',
    durationMinutes: 30,
    allowedAttempts: 1,
    shuffleQuestions: false,
    shuffleOptions: false,
  })
  const mid = r.data
  await lecturer.put(`/exams/${mid.id}/questions`, { questions: [{ questionId: mcq.id, marks: 5 }] })
  const tomorrow = Date.now() + 86400000
  r = await lecturer.post(`/exams/${mid.id}/schedule`, {
    startsAt: new Date(tomorrow).toISOString(),
    endsAt: new Date(tomorrow + 600000).toISOString(),
  })
  check('window shorter than the duration is rejected (400)', r.status === 400)
  r = await lecturer.post(`/exams/${mid.id}/schedule`, {
    startsAt: new Date(tomorrow).toISOString(),
    endsAt: new Date(tomorrow + 3600000).toISOString(),
  })
  r = await lecturer.post(`/exams/${mid.id}/unschedule`)
  check('lecturer can unschedule before it starts', r.status === 200 && r.data.status === 'DRAFT')
  await lecturer.post(`/exams/${mid.id}/schedule`, {
    startsAt: new Date(tomorrow).toISOString(),
    endsAt: new Date(tomorrow + 3600000).toISOString(),
  })
  r = await lecturer.post(`/exams/${mid.id}/cancel`, { reason: 'Moved to next week' })
  check(
    'lecturer cancels an exam; students see the reason',
    r.status === 200 &&
      r.data.status === 'CANCELLED' &&
      (await student2.get('/me/exams')).data.some(
        (e) => e.id === mid.id && e.cancelReason === 'Moved to next week',
      ),
  )
  r = await lecturer.post(`/courses/${c}/exams`, {
    title: 'Scratch',
    examType: 'MOCK',
    durationMinutes: 10,
    allowedAttempts: 2,
    shuffleQuestions: false,
    shuffleOptions: false,
  })
  r = await lecturer.del(`/exams/${r.data.id}`)
  check('a draft exam can be deleted', r.status === 204)
}
