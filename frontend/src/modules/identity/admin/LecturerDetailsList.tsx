import type { Profile } from '../api/profileApi'
import { qualificationLevels } from '../shared/qualificationLevels'

/** The qualifications and the teaching experience of one lecturer, line by line. */
export function LecturerDetailsList({ profile: p }: { profile: Profile }) {
  const details = [
    ['Department or subject area', p.department],
    ['Highest qualification', p.qualificationLevel ? qualificationLevels[p.qualificationLevel] : null],
    ['Qualification', p.qualification],
    ['Teaching experience', yearsText(p.yearsExperience)],
    ['Current workplace', p.workplace],
  ]
  return (
    <dl className="details">
      {details.map(([label, value]) => (
        <DetailRow key={label} label={label!} value={value} />
      ))}
      {p.profileLink ? (
        <>
          <dt>LinkedIn or website</dt>
          <dd>
            <a href={p.profileLink} target="_blank" rel="noopener noreferrer">
              {p.profileLink}
            </a>
          </dd>
        </>
      ) : null}
      <DetailRow label="About the teaching" value={p.aboutTeaching} />
    </dl>
  )
}

/** One line. An empty answer shows a dash. */
function DetailRow({ label, value }: { label: string; value?: string | null }) {
  return (
    <>
      <dt>{label}</dt>
      <dd style={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{value || '—'}</dd>
    </>
  )
}

/** 1 becomes "1 year". Nothing for older accounts that never told us. */
function yearsText(years?: number | null) {
  if (years === null || years === undefined) return null
  return years === 1 ? '1 year' : `${years} years`
}
