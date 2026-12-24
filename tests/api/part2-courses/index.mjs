import { createCourse } from './create-course.mjs'
import { uploadMaterials } from './upload-materials.mjs'
import { courseAccess } from './course-access.mjs'
import { useMaterials } from './use-materials.mjs'
import { learningPath } from './learning-path.mjs'
import { adminCourses } from './admin-courses.mjs'
import { archiveCourse } from './archive-course.mjs'
import { packages } from './packages.mjs'
import { monthAccess, wholeCourse } from './month-access.mjs'
import { activateMonth } from './activate-month.mjs'
import { deleteTopic } from './delete-topic.mjs'
import { liveClasses, recordings } from './live-classes.mjs'
import { classSecurity, lessons, months } from './months.mjs'

/** Part 2: courses, topics and materials. The steps must run in this order. */
export async function part2() {
  await createCourse()
  await uploadMaterials()
  await courseAccess()
  await useMaterials()
  await learningPath()
  await adminCourses()
  await archiveCourse()
  await packages()
  await monthAccess()
  await wholeCourse()
  await activateMonth()
  await deleteTopic()
  await recordings()
  await liveClasses()
  await months()
  await lessons()
  await classSecurity()
}
