import { LayoutDashboard } from 'lucide-react'
import type { AppModule } from '../../app/types'
import { DashboardPage } from './DashboardPage'
import { ModuleTilesWidget } from './widgets/ModuleTiles'
import { ClassActivityWidget, StudyHeatmapWidget } from './widgets/ActivityWidgets'
import { ContinueLearningWidget } from './widgets/ContinueLearningWidget'
import { LiveActivityWidget } from './widgets/LiveActivityWidget'
import { PendingTasksWidget } from './widgets/PendingTasksWidget'
import { QuickCreateWidget } from './widgets/QuickCreateWidget'
import { TodayLecturerWidget, TodayStudentWidget } from './widgets/TodayWidgets'
import { WeeklyGoalWidget } from './widgets/WeeklyGoalWidget'
import { LecturerKpis } from './widgets/LecturerKpis'
import { SignInsWidget } from './widgets/SignInsWidget'
import { StudentKpis } from './widgets/StudentKpis'

/** The dashboard pages, their sidebar links and the cards shown on them. */
export const dashboardModule: AppModule = {
  name: 'Dashboard',
  section: 'Home',
  sectionHint: {
    student: 'Your day at a glance',
    lecturer: 'Your classes at a glance',
    admin: 'The whole platform at a glance',
  },
  sidebarOrder: { student: 0, lecturer: 0, admin: 0 },
  routes: [
    { path: '/student/dashboard', element: <DashboardPage />, roles: ['student'] },
    { path: '/lecturer/dashboard', element: <DashboardPage />, roles: ['lecturer'] },
    { path: '/admin/dashboard', element: <DashboardPage />, roles: ['admin'] },
  ],
  nav: [
    { label: 'Dashboard', to: '/student/dashboard', roles: ['student'], icon: LayoutDashboard },
    { label: 'Dashboard', to: '/lecturer/dashboard', roles: ['lecturer'], icon: LayoutDashboard },
    { label: 'Dashboard', to: '/admin/dashboard', roles: ['admin'], icon: LayoutDashboard },
  ],
  widgets: [
    {
      id: 'module-tiles',
      roles: ['student', 'lecturer', 'admin'],
      component: ModuleTilesWidget,
      order: 200,
      wide: true,
    },
    { id: 'student-kpis', roles: ['student'], component: StudentKpis, order: -10, wide: true },
    { id: 'weekly-goal', roles: ['student'], component: WeeklyGoalWidget, order: 6 },
    { id: 'lecturer-kpis', roles: ['lecturer'], component: LecturerKpis, order: -10, wide: true },
    { id: 'continue-learning', roles: ['student'], component: ContinueLearningWidget, order: 1 },
    { id: 'today-student', roles: ['student'], component: TodayStudentWidget, order: 2 },
    { id: 'study-heatmap', roles: ['student'], component: StudyHeatmapWidget, order: 27 },
    { id: 'today-lecturer', roles: ['lecturer'], component: TodayLecturerWidget, order: 2 },
    { id: 'quick-create', roles: ['lecturer'], component: QuickCreateWidget, order: 3 },
    { id: 'class-activity', roles: ['lecturer'], component: ClassActivityWidget, order: 25 },
    { id: 'admin-pending', roles: ['admin'], component: PendingTasksWidget, order: 6 },
    { id: 'admin-live', roles: ['admin'], component: LiveActivityWidget, order: 12 },
    { id: 'admin-signins', roles: ['admin'], component: SignInsWidget, order: 5, wide: true },
  ],
}
