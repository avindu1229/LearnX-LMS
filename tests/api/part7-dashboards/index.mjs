import { studentDashboard } from './student-dashboard.mjs'
import { lecturerDashboard } from './lecturer-dashboard.mjs'
import { adminDashboard } from './admin-dashboard.mjs'

/** Part 7: the three dashboards. The steps must run in this order. */
export async function part7() {
  await studentDashboard()
  await lecturerDashboard()
  await adminDashboard()
}
