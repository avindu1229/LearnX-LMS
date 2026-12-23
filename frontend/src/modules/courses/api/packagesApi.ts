import { api } from '../../../lib/api'

/** The types of a package. */
export type PackageKind = 'MAIN' | 'REVISION' | 'PAPER' | 'OTHER'

/** One package of a course, for example the revision class. */
export interface CoursePackage {
  id: number
  courseId: number
  kind: PackageKind
  name: string
  topicCount: number
}

/** The types with their names, for the buttons in the form. */
export const packageKinds: { value: PackageKind; label: string }[] = [
  { value: 'MAIN', label: 'Main class' },
  { value: 'REVISION', label: 'Revision class' },
  { value: 'PAPER', label: 'Paper class' },
  { value: 'OTHER', label: 'Other' },
]

/** Calls for the packages of a course, and for opening a month by hand. */
export const packagesApi = {
  packages: (courseId: number) => api.get<CoursePackage[]>(`/courses/${courseId}/packages`),
  create: (courseId: number, kind: PackageKind, name: string) =>
    api.post<CoursePackage>(`/courses/${courseId}/packages`, { kind, name }),
  remove: (id: number) => api.delete(`/packages/${id}`),
  openMonth: (studentId: number, packageId: number, period: string) =>
    api.post('/admin/month-access', { studentId, packageId, period }),
}
