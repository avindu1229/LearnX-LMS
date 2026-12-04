import type { RoleModule } from '../../shared/types.ts'
import { AdminDashboard } from './AdminDashboard.tsx'
import { ApprovalsPage } from './ApprovalsPage.tsx'
import { StudentsPage, TeachersPage } from './UserLists.tsx'

// Add `page: SomeComponent` to a nav entry to turn its Coming Soon page into a real page.
export const adminModule: RoleModule = {
  role: 'admin',
  base: '/admin',
  nav: [
    { slug: '', page: AdminDashboard, label: 'Dashboard', description: 'Platform overview.' },
    { slug: 'students', page: StudentsPage, label: 'Students', description: 'All registered students.' },
    { slug: 'teachers', page: TeachersPage, label: 'Teachers', description: 'All registered teachers.' },
    { slug: 'approvals', page: ApprovalsPage, label: 'Teacher Approvals', description: 'Approve or reject teacher registrations.' },
    { slug: 'user-management', label: 'User Management', description: 'Advanced user tools: edit profiles, suspend accounts and reset passwords.' },
    { slug: 'course-management', label: 'Course Management', description: 'Create, publish and organise courses and their content.' },
    { slug: 'financial-management', label: 'Financial Management', description: 'Payments, invoices and detailed revenue records.' },
    { slug: 'reports', label: 'Reports & Analytics', description: 'Platform-wide reports, trends and exports.' },
    { slug: 'settings', label: 'Platform Settings', description: 'Branding, notifications, security and system configuration.' },
  ],
}
