import { api } from '../../../lib/api'

/** The types of a class. In the code and the database a class is called a package. MAIN is the theory class. */
export type PackageKind = 'MAIN' | 'REVISION' | 'PAPER' | 'OTHER'

/** One class of a lecturer, for example the revision class. */
export interface CoursePackage {
  id: number
  courseId: number
  kind: PackageKind
  name: string
  topicCount: number
  monthCount: number
  /** How many months this student has. For a lecturer this is every month. */
  openMonthCount: number
  tutes: number
  papers: number
  recordings: number
  /** Not published yet. Always 0 for a student. */
  drafts: number
  nextLiveAt?: string | null
}

/** The types with their names, for the buttons in the form. */
export const packageKinds: { value: PackageKind; label: string }[] = [
  { value: 'MAIN', label: 'Theory class' },
  { value: 'REVISION', label: 'Revision class' },
  { value: 'PAPER', label: 'Paper class' },
  { value: 'OTHER', label: 'Other' },
]

/** Calls for the classes of a course, and for opening a month by hand. */
export const packagesApi = {
  packages: (courseId: number) => api.get<CoursePackage[]>(`/courses/${courseId}/packages`),
  create: (courseId: number, kind: PackageKind, name: string) =>
    api.post<CoursePackage>(`/courses/${courseId}/packages`, { kind, name }),
  ask: (courseId: number, name: string) => api.post(`/courses/${courseId}/class-requests`, { name }),
  remove: (id: number) => api.delete(`/packages/${id}`),
  /** One month in every class of the course. */
  activateMonth: (studentId: number, courseId: number, period: string) =>
    api.post(`/admin/courses/${courseId}/month-access`, { studentId, period }),
  /** One month in one class. */
  openMonth: (studentId: number, packageId: number, period: string) =>
    api.post('/admin/month-access', { studentId, packageId, period }),
}
