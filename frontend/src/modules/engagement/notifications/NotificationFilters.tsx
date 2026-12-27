import { categoryLabel, type NotificationCategory } from '../api/notificationsApi'
import { categoryIcons } from './categoryIcons'

/** What NotificationFilters needs. */
type NotificationFiltersProps = {
  unreadOnly: boolean
  setUnreadOnly: (on: boolean) => void
  category: string
  setCategory: (category: string) => void
}

/** Buttons to show all or only unread, and only one kind. */
export function NotificationFilters({
  unreadOnly,
  setUnreadOnly,
  category,
  setCategory,
}: NotificationFiltersProps) {
  return (
    <div className="stack-sm notification-filters">
      <div className="choices" role="group" aria-label="All or unread">
        <Chip on={!unreadOnly} onClick={() => setUnreadOnly(false)}>
          All
        </Chip>
        <Chip on={unreadOnly} onClick={() => setUnreadOnly(true)}>
          Unread
        </Chip>
      </div>
      <div className="choices" role="group" aria-label="Kind">
        <Chip on={category === ''} onClick={() => setCategory('')}>
          All kinds
        </Chip>
        {(Object.keys(categoryLabel) as NotificationCategory[]).map((kind) => {
          const Icon = categoryIcons[kind]
          return (
            <Chip key={kind} on={category === kind} onClick={() => setCategory(kind)}>
              <Icon size={15} />
              {categoryLabel[kind]}
            </Chip>
          )
        })}
      </div>
    </div>
  )
}

/** One round button that is on or off. */
function Chip({
  on,
  onClick,
  children,
}: {
  on: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button className={`chip ${on ? 'on' : ''}`} aria-pressed={on} onClick={onClick}>
      {children}
    </button>
  )
}
