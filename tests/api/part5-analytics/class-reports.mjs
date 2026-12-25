import { check } from '../lib/checks.mjs'
import { lecturer, lecturer2, student, student2, ctx } from '../lib/users.mjs'

/** The lecturer sees how the class is doing. */
export async function classReports() {
  const c = ctx.courseId

  let r = await lecturer.get(`/lecturer/courses/${c}/analytics`)
  check(
    'class analytics: average, distribution, weakest topics',
    r.status === 200 &&
      r.data.assessedCount >= 1 &&
      r.data.distribution.length === 4 &&
      r.data.weakestTopics.length > 0,
    JSON.stringify(r.data).slice(0, 300),
  )
  r = await lecturer.get(`/lecturer/courses/${c}/heatmap`)
  const row = r.data?.students?.find((s) => s.fullName === 'Nimali Silva')
  check(
    'heatmap shows each student per topic (no emails)',
    r.status === 200 && row?.cells.some((x) => x.status === 'WEAK') && !JSON.stringify(r.data).includes('@'),
  )
  r = await lecturer.get(`/lecturer/courses/${c}/questions`)
  check(
    'question statistics per question',
    r.status === 200 && r.data.length >= 4 && typeof r.data[0].correctRate === 'number',
  )
  r = await lecturer.get(`/lecturer/courses/${c}/students`)
  check(
    'student list with weak topic counts, weakest first',
    r.status === 200 && r.data.some((s) => s.weakTopics >= 1),
  )
  r = await lecturer.get(`/lecturer/students/${student2.user.id}/insight?courseId=${c}`)
  check(
    "lecturer opens one student's insight",
    r.status === 200 && r.data.topics.length === 2 && r.data.performance.assessmentCount === 2,
  )
  r = await lecturer.get(`/lecturer/students/${student.user.id}/insight?courseId=${c}`)
  check('SECURITY: insight for a student not in the course (404)', r.status === 404)
  r = await lecturer2.get(`/lecturer/courses/${c}/analytics`)
  check('SECURITY: another lecturer cannot see this class (404)', r.status === 404)
  r = await student2.get(`/lecturer/courses/${c}/analytics`)
  check('SECURITY: students cannot open class analytics (403)', r.status === 403)
  r = await lecturer.get('/lecturer/overview')
  check(
    'lecturer overview lists courses with struggling students',
    r.status === 200 && r.data.some((x) => x.courseId === c && x.strugglingStudents >= 1),
  )
}
