import { Users } from 'lucide-react'
import { Card } from '../../../components/Card'
import { Donut } from '../../../components/charts/Donut'
import { Loader } from '../../../components/Loader'
import { useApi } from '../../../lib/useApi'
import { usersApi } from '../api/usersApi'

/** Donut of users by role, from the real /admin/stats numbers. */
export function UsersByRoleWidget() {
  const state = useApi(usersApi.stats, [])
  return (
    <Card title="Users by role" icon={Users}>
      <Loader state={state}>
        {(s) => (
          <Donut
            centerLabel="users"
            data={[
              { name: 'Students', value: s.students },
              { name: 'Lecturers', value: s.lecturers },
              { name: 'Admins', value: s.admins },
            ]}
          />
        )}
      </Loader>
    </Card>
  )
}
