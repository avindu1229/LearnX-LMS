import { check } from '../lib/checks.mjs'
import { lecturer, student, student2, ctx } from '../lib/users.mjs'

/** The learning path shows the student's own progress for each topic. */
export async function learningPath() {
  let r = await student2.get(`/courses/${ctx.courseId}/path`)
  const stop = r.data?.find?.((s) => s.topicId === ctx.topic1)
  check('path: one stop for each topic', r.status === 200 && r.data.length >= 2)
  check(
    'path: a finished topic has the first star only',
    stop?.stars.read === true && stop.stars.practised === false && stop.stars.mastered === false,
  )
  r = await student2.get('/me/courses/progress')
  const mine = r.data?.find?.((p) => p.courseId === ctx.courseId)
  check('progress: 1 of 2 materials is read', mine?.doneCount === 1 && mine.materialCount === 2)
  r = await student.get(`/courses/${ctx.courseId}/path`)
  check('SECURITY: a student who has not paid cannot see the path (404)', r.status === 404)
  r = await lecturer.get(`/courses/${ctx.courseId}/path`)
  check('path: only for students (403)', r.status === 403)
}
