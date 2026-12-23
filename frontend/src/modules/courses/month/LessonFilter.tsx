import type { ItemType, LessonItem } from './lessonLook'
import { lessonLook } from './lessonLook'

/** The chosen type, or all lessons. */
export type LessonFilterValue = ItemType | 'ALL'

/** Buttons to see only live classes, recordings, tutes or papers. The number says how many there are. */
export function LessonFilter({
  items,
  value,
  onChange,
}: {
  items: LessonItem[]
  value: LessonFilterValue
  onChange: (value: LessonFilterValue) => void
}) {
  const types = Object.keys(lessonLook) as ItemType[]
  const options = [
    { value: 'ALL' as const, name: 'All lessons', icon: null, count: items.length },
    ...types.map((type) => ({
      value: type,
      name: lessonLook[type].many,
      icon: lessonLook[type].icon,
      count: items.filter((item) => item.type === type).length,
    })),
  ]
  return (
    <div className="lesson-filter" role="group" aria-label="Which lessons?">
      {options.map(({ value: option, name, icon: Icon, count }) => (
        <button
          key={option}
          className={option === value ? 'on' : ''}
          aria-pressed={option === value}
          onClick={() => onChange(option)}
        >
          {Icon ? <Icon size={16} /> : null} {name} <small>{count}</small>
        </button>
      ))}
    </div>
  )
}
