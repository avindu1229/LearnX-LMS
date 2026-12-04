import type { AppModule } from '../../app/types'
import { ComingSoon } from '../../components/ui'
import { MyCoursesPage, MyCoursesWidget } from './MyCoursesPage'

/** Module 2 — Course & AI Learning (owner: M2). Add your pages, links and widgets here. */
export const coursesModule: AppModule = {
  name: 'Courses',
  routes: [
    { path: '/courses', element: <MyCoursesPage />, roles: ['student', 'lecturer'] },
    { path: '/ai-tutor', element: <ComingSoon title="AI tutor" owner="Module 2">Ask questions about your course materials.</ComingSoon>, roles: ['student'] },
    { path: '/admin/courses', element: <ComingSoon title="All courses" owner="Module 2">Subjects and course offerings.</ComingSoon>, roles: ['admin'] },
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
