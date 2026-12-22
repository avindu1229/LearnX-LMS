import { LogIn } from 'lucide-react'
import { Card } from '../../../components/Card'
import { AreaTrend } from '../../../components/charts/AreaTrend'
import { Loader } from '../../../components/Loader'
import { useApi } from '../../../lib/useApi'
import { dashboardApi } from '../api/dashboardApi'

/** Dashboard card: sign-ins of the last 7 days. */
export function SignInsWidget() {
  const state = useApi(dashboardApi.admin, [])
  return (
    <Card title="Sign-ins in the last 7 days" icon={LogIn}>
      <Loader state={state}>
        {(d) => (
          <AreaTrend
            data={d.signIns}
            xKey="day"
            series={[
              { key: 'students', label: 'Students' },
              { key: 'lecturers', label: 'Lecturers' },
              { key: 'admins', label: 'Admins' },
            ]}
          />
        )}
      </Loader>
    </Card>
  )
}
