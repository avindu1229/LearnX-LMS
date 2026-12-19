import type { AppModule } from '../../app/types'
import { ComingSoon } from '../../components/ui'
import { CourseDetailPage } from './CourseDetailPage'
import { AdminCoursesPage } from './ManageCoursesPage'
import { MyCoursesPage, MyCoursesWidget } from './MyCoursesPage'

/** Module 2 — Course & AI Learning (owner: M2). */
export const coursesModule: AppModule = {
  name: 'Courses',
  routes: [
    { path: '/courses', element: <MyCoursesPage />, roles: ['student', 'lecturer'] },
    { path: '/courses/:id', element: <CourseDetailPage />, roles: ['student', 'lecturer', 'admin'] },
    { path: '/ai-tutor', element: <ComingSoon title="AI tutor" owner="Module 2">Ask questions about your course materials.</ComingSoon>, roles: ['student'] },
    { path: '/admin/courses', element: <AdminCoursesPage />, roles: ['admin'] },
  ],
  nav: [
    { label: 'My courses', to: '/courses', roles: ['student', 'lecturer'], icon: '📚' },
    { label: 'AI tutor', to: '/ai-tutor', roles: ['student'], icon: '🤖' },
    { label: 'Courses', to: '/admin/courses', roles: ['admin'], icon: '📚' },
  ],
  widgets: [
    { id: 'my-courses', roles: ['student', 'lecturer'], component: MyCoursesWidget, order: 10 },
  ],
}
