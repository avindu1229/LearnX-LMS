import { ChartColumn, Target, TrendingUp } from 'lucide-react'
import type { AppModule } from '../../app/types'
import { ComingSoon } from '../../components/ui'
import { placeholderWidget } from '../../components/PlaceholderWidget'

/** Module 4 — Adaptive Academic Intelligence (owner: M4). */
export const analyticsModule: AppModule = {
  name: 'Analytics',
  routes: [
    { path: '/student/progress', element: <ComingSoon title="My progress" owner="Module 4">Topic strengths, weak areas and exam readiness.</ComingSoon>, roles: ['student'] },
    { path: '/lecturer/insights', element: <ComingSoon title="Class insights" owner="Module 4">Which topics your class finds hardest.</ComingSoon>, roles: ['lecturer'] },
  ],
  nav: [
    { label: 'My progress', to: '/student/progress', roles: ['student'], icon: TrendingUp, group: 'Learning' },
    { label: 'Class insights', to: '/lecturer/insights', roles: ['lecturer'], icon: ChartColumn, group: 'Teaching' },
  ],
  widgets: [
    { id: 'study-now', roles: ['student'], component: placeholderWidget('What should I study now?', 'Module 4', 'Personal study suggestions based on your results.', { preview: 'area', icon: Target }), order: 5 },
    { id: 'class-insights', roles: ['lecturer'], component: placeholderWidget('Class insights', 'Module 4', 'Weak topics across your courses.', { preview: 'bar', icon: ChartColumn }), order: 30 },
  ],
}
