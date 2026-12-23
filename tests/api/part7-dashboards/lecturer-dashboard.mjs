import { check } from '../lib/checks.mjs'
import { lecturer, lecturer2 } from '../lib/users.mjs'

/** The lecturer dashboard counts only their own courses. */
export async function lecturerDashboard() {
  let r = await lecturer.get('/dashboard/lecturer')
  check(
    'lecturer dashboard: own courses, students and class average',
    r.status === 200 &&
      r.data.kpis.courses >= 1 &&
      r.data.kpis.activeStudents >= 1 &&
      r.data.kpis.classAverage !== null,
  )
  check(
    'lecturer dashboard: marking %, today list and class activity',
    typeof r.data.hero.markedPercent === 'number' &&
      Array.isArray(r.data.today) &&
      r.data.activity.weeks.length === 16,
  )
  const l2 = await lecturer2.get('/dashboard/lecturer'),
    l2Courses = await lecturer2.get('/courses/mine')
  check(
    'PRIVACY: a second lecturer only counts their own courses',
    l2.status === 200 &&
      l2.data.kpis.courses === l2Courses.data.filter((x) => x.status !== 'ARCHIVED').length &&
      l2.data.kpis.courses < r.data.kpis.courses,
  )
}
