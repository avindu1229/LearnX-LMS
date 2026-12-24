/** The highest qualification a lecturer can pick. The codes are saved in the database. */
export const qualificationLevels = {
  DIPLOMA: 'Diploma',
  BACHELOR: "Bachelor's degree",
  MASTER: "Master's degree",
  DOCTORATE: 'Doctorate (PhD)',
  OTHER: 'Other qualification',
}

/** One of the codes above. */
export type QualificationLevel = keyof typeof qualificationLevels
