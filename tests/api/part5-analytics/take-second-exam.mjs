import { check } from '../lib/checks.mjs'
import { lecturer, student2, ctx } from '../lib/users.mjs'

/** The student takes the second exam and gets the result. */
export async function takeSecondExam() {
  const { quiz2, q1, q2 } = ctx
  await new Promise((res) => setTimeout(res, 3000))
  const att = (await student2.post(`/exams/${quiz2.id}/attempts`)).data
  await student2.put(`/attempts/${att.id}/answers/${q1.id}`, {
    optionId: q1.options.find((o) => !o.isCorrect).id,
  })
  await student2.put(`/attempts/${att.id}/answers/${q2.id}`, { text: 'TRUE' })
  await student2.post(`/attempts/${att.id}/submit`)
  const before = (await student2.get('/me/marks')).data
  const waiting = before.waiting.find((x) => x.attemptId === att.id)
  check(
    'a finished exam waits in "My performance", and its mark stays secret before the release',
    !!waiting && !/percentage|score/i.test(JSON.stringify(before.waiting)),
    JSON.stringify(before),
  )
  await lecturer.post(`/exams/${quiz2.id}/results/verify`, {})
  let r = await lecturer.post(`/exams/${quiz2.id}/results/release`, {})
  check('second exam (all objective) is marked, verified and released', r.data?.released === 1)
  const after = (await student2.get('/me/marks')).data
  check(
    'after the release the mark is in "My performance"',
    after.marks.length === before.marks.length + 1 && !after.waiting.some((x) => x.attemptId === att.id),
    JSON.stringify(after),
  )
}
