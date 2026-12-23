import { ArrowRight, ClipboardList } from 'lucide-react'
import { motion } from 'motion/react'
import { Link } from 'react-router'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { ease } from '../../../components/motion/ease'
import { useApi } from '../../../lib/useApi'
import { dashboardApi } from '../api/dashboardApi'

/** Dashboard card: work that waits for the lecturer. */
export function PendingTasksWidget() {
  const state = useApi(dashboardApi.admin, [])
  return (
    <Card title="Needs attention" icon={ClipboardList}>
      <Loader state={state}>
        {(d) => (
          <div className="pt-list">
            {d.attention.map((t, i) => (
              <motion.div
                key={t.label}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 + i * 0.08, ease }}
              >
                <Link to={t.to} className={`pt-item pt-${t.tone}`}>
                  <span className="pt-count">{t.count}</span>
                  <span className="pt-label">{t.label}</span>
                  <ArrowRight size={15} className="pt-go" />
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </Loader>
    </Card>
  )
}
