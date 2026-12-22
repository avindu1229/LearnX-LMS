import { check, part } from '../lib/checks.mjs'
import { lecturer, student, student2, anon } from '../lib/users.mjs'

/** The student dashboard, and who may not open the others. */
export async function studentDashboard() {
  part('Part 7 · Real dashboards for students, lecturers and admins')
  let r = await student2.get('/dashboard/student')
  check(
    'student dashboard: XP, level, streak and week',
    r.status === 200 && r.data.level.xp > 0 && r.data.level.level >= 1 && r.data.week.length === 7,
  )
  check(
    'student dashboard: average score from released results',
    r.data.kpis.averageScore !== null && r.data.kpis.courses >= 1,
  )
  check(
    'student dashboard: 16-week heatmap and weekly goal',
    r.data.heatmap.weeks.length === 16 &&
      r.data.heatmap.weeks.every((w) => w.length === 7) &&
      r.data.weeklyGoal.lessons.target > 0,
  )
  r = await student.get('/dashboard/lecturer')
  check('SECURITY: a student cannot open the lecturer dashboard (403)', r.status === 403)
  r = await student.get('/dashboard/admin')
  check('SECURITY: a student cannot open the admin dashboard (403)', r.status === 403)
  r = await lecturer.get('/dashboard/admin')
  check('SECURITY: a lecturer cannot open the admin dashboard (403)', r.status === 403)
  r = await anon.get('/dashboard/student')
  check('SECURITY: dashboards need sign-in (401)', r.status === 401)
}
