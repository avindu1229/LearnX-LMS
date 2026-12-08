import { useCurrentUser } from '../../app/AuthContext'
import { modules } from '../../app/modules'
import { Stagger, StaggerItem } from '../../components/motion'
import { DashboardHero } from './DashboardHero'

/**
 * One dashboard for every role: a welcome banner, then cards from each module's `widgets` list.
 * Members add their dashboard card in their own module file — not here.
 * Cards appear one after another with a small animation.
 */
export function DashboardPage() {
  const user = useCurrentUser()
  const widgets = modules
    .flatMap((m) => m.widgets)
    .filter((w) => w.roles.includes(user.role))
    .sort((a, b) => (a.order ?? 50) - (b.order ?? 50))

  return (
    <>
      <DashboardHero />
      <Stagger className="widgets">
        {widgets.map(({ id, component: Widget, wide }) => (
          <StaggerItem key={id} className={wide ? 'widget-wide' : undefined}>
            <Widget />
          </StaggerItem>
        ))}
      </Stagger>
    </>
  )
}
