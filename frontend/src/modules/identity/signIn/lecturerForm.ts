/** What a lecturer types in the application form. */
export type LecturerFields = {
  fullName: string
  email: string
  phone: string
  department: string
  workplace: string
  qualificationLevel: string
  qualification: string
  yearsExperience: string
  aboutTeaching: string
  profileLink: string
}

/** An empty application form. */
export const emptyLecturer: LecturerFields = {
  fullName: '',
  email: '',
  phone: '',
  department: '',
  workplace: '',
  qualificationLevel: '',
  qualification: '',
  yearsExperience: '',
  aboutTeaching: '',
  profileLink: '',
}

/** What each part of the form needs: the values, and a way to change one of them. */
export type LecturerFormPart = {
  form: LecturerFields
  change: (key: keyof LecturerFields) => (e: { target: { value: string } }) => void
}
