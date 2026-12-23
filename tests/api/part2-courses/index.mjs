import { createCourse } from './create-course.mjs'
import { uploadMaterials } from './upload-materials.mjs'
import { courseAccess } from './course-access.mjs'
import { useMaterials } from './use-materials.mjs'

/** Part 2: courses, topics and materials. The steps must run in this order. */
export async function part2() {
  await createCourse()
  await uploadMaterials()
  await courseAccess()
  await useMaterials()
}
