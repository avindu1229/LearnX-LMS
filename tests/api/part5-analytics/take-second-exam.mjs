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
  await lecturer.post(`/exams/${quiz2.id}/results/verify`, {})
  let r = await lecturer.post(`/exams/${quiz2.id}/results/release`, {})
  check('second exam (all objective) is marked, verified and released', r.data?.released === 1)
}
