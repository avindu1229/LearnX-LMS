import { type ItemType, lessonLook } from './lessonLook'

/** What LessonTypes needs. */
type LessonTypesProps = {
  value: ItemType | null
  /** A live class needs a day from today. */
  past: boolean
  onChoose: (type: ItemType) => void
}

/** Four big buttons: live class, recording, tute or paper. */
export function LessonTypes({ value, past, onChoose }: LessonTypesProps) {
  return (
    <div className="lesson-types">
      {(Object.keys(lessonLook) as ItemType[]).map((type) => {
        const { name, icon: Icon, tone } = lessonLook[type]
        const off = type === 'LIVE' && past
        return (
          <button
            key={type}
            type="button"
            className={`lesson-type-button ${tone} ${value === type ? 'on' : ''}`}
            aria-pressed={value === type}
            disabled={off}
            title={off ? 'This day is over. Choose today or a later day for a live class.' : undefined}
            onClick={() => onChoose(type)}
          >
            <Icon size={22} /> {name}
          </button>
        )
      })}
    </div>
  )
}
