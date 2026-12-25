import { ArrowLeft } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { useCurrentUser } from '../../../app/AuthContext'
import type { LessonsData } from '../api/monthsApi'
import { usePlace } from '../classes/usePlace'
import { usePrices } from '../classes/usePrices'
import { MaterialViewer } from '../materials/MaterialViewer'
import { LessonsView } from './LessonsView'
import { LockedMonth } from './LockedMonth'
import { MonthBanner } from './MonthBanner'
import { MonthTools } from './MonthTools'

/** What MonthContent needs. `onChange` loads the month again. */
type MonthContentProps = { data: LessonsData; period: string; onChange: () => void }

/** Everything on the page of one month: the banner, the lessons and the topics. */
export function MonthContent({ data, period, onChange }: MonthContentProps) {
  const navigate = useNavigate()
  const student = useCurrentUser().role === 'student'
  const { materialId, openMaterial } = usePlace()
  const prices = usePrices(data.course, data.isOwner)
  const coursePage = `/courses/${data.course.id}?class=${data.class?.id ?? 'open'}`
  return (
    <div className="stack">
      <Link className="back-link" to={coursePage}>
        <ArrowLeft size={15} /> All months of {data.course.title}
      </Link>
      <MonthBanner
        data={data}
        period={period}
        student={student}
        actions={
          prices && data.month ? (
            <MonthTools
              data={data}
              month={data.month}
              prices={prices}
              onRemoved={() => navigate(coursePage, { replace: true })}
            />
          ) : null
        }
      />
      {student && !data.isOpen ? <LockedMonth period={period} /> : null}
      <LessonsView data={data} onChange={onChange} />
      <MaterialViewer
        id={materialId}
        student={student}
        onClose={() => openMaterial(null)}
        onCompleted={onChange}
      />
    </div>
  )
}
