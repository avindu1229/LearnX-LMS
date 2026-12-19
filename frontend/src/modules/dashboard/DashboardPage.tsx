import { useCurrentUser } from '../../app/AuthContext'
import { modules } from '../../app/modules'
import { PageHeader } from '../../components/ui'

const subtitles = {
  student: 'Your courses, exams and progress in one place.',
  lecturer: 'Your courses, assessments and class insights.',
  admin: 'Platform overview, users and security.',
}

/**
 * One dashboard for every role. The cards come from each module's `widgets` list,
 * so members add their dashboard card in their own module file — not here.
 */
export function DashboardPage() {
  const user = useCurrentUser()
  const widgets = modules
    .flatMap((m) => m.widgets)
    .filter((w) => w.roles.includes(user.role))
    .sort((a, b) => (a.order ?? 50) - (b.order ?? 50))

  return (
    <>
      <PageHeader title={`Welcome, ${user.fullName.split(' ')[0]}`} subtitle={subtitles[user.role]} />
      <div className="widgets">
        {widgets.map(({ id, component: Widget, wide }) => (
          <div key={id} className={wide ? 'widget-wide' : undefined} style={wide ? { gridColumn: '1 / -1' } : undefined}>
            <Widget />
          </div>
        ))}
      </div>
    </>
  )
}
