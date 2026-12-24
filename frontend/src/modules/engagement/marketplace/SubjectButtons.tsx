import { useApi } from '../../../lib/useApi'
import { subjectLook } from '../../courses/shared/courseLook'
import { marketplaceApi } from '../api/marketplaceApi'

/** One button for each subject on sale. With only one subject there is nothing to choose. */
export function SubjectButtons({ chosen, onChoose }: { chosen: string; onChoose: (name: string) => void }) {
  const { data } = useApi(marketplaceApi.subjects, [])
  if (!data || data.length < 2) return null
  return (
    <div className="choices" role="group" aria-label="Subjects">
      <button className={`chip ${chosen ? '' : 'on'}`} aria-pressed={!chosen} onClick={() => onChoose('')}>
        All subjects
      </button>
      {data.map(({ name, courses }) => {
        const { icon: Icon } = subjectLook(name)
        const on = chosen === name
        return (
          <button
            key={name}
            className={`chip ${on ? 'on' : ''}`}
            aria-pressed={on}
            onClick={() => onChoose(name)}
          >
            <Icon size={16} />
            {name} <small>{courses}</small>
          </button>
        )
      })}
    </div>
  )
}
