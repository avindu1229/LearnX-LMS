import type { AppModule } from '../../app/types'
import { LecturerInsightsPage } from './LecturerInsightsPage'
import { StudentProgressPage } from './StudentProgressPage'
import { ClassInsightsWidget, StudyNowWidget } from './widgets'

/** Module 4 — Adaptive Academic Intelligence (owner: M4). */
export const analyticsModule: AppModule = {
  name: 'Analytics',
  routes: [
    { path: '/student/progress', element: <StudentProgressPage />, roles: ['student'] },
    { path: '/lecturer/insights', element: <LecturerInsightsPage />, roles: ['lecturer'] },
  ],
  nav: [
    { label: 'My progress', to: '/student/progress', roles: ['student'], icon: '📈' },
    { label: 'Class insights', to: '/lecturer/insights', roles: ['lecturer'], icon: '📊' },
  ],
  widgets: [
    { id: 'study-now', roles: ['student'], component: StudyNowWidget, order: 5 },
    { id: 'class-insights', roles: ['lecturer'], component: ClassInsightsWidget, order: 30 },
  ],
}
