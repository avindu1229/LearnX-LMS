import { secondExam } from './second-exam.mjs'
import { takeSecondExam } from './take-second-exam.mjs'
import { studentProgress } from './student-progress.mjs'
import { recommendations } from './recommendations.mjs'
import { studyPlan } from './study-plan.mjs'
import { challenges } from './challenges.mjs'
import { classReports } from './class-reports.mjs'
import { analyticsSettings } from './analytics-settings.mjs'

/** Part 5: marks, study advice and class reports. The steps must run in this order. */
export async function part5() {
  await secondExam()
  await takeSecondExam()
  await studentProgress()
  await recommendations()
  await studyPlan()
  await challenges()
  await classReports()
  await analyticsSettings()
}
