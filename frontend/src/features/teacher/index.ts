import type { RoleModule } from '../../shared/types.ts'
import { TeacherDashboard } from './TeacherDashboard.tsx'
import { EnrolmentRequestsPage, MyCoursesPage, MyStudentsPage } from './TeacherPages.tsx'

// Add `page: SomeComponent` to a nav entry to turn its Coming Soon page into a real page.
export const teacherModule: RoleModule = {
  role: 'teacher',
  base: '/teacher',
  nav: [
    { slug: '', page: TeacherDashboard, label: 'Dashboard', description: 'Your teaching overview.' },
    { slug: 'courses', page: MyCoursesPage, label: 'My Courses', description: 'The courses assigned to you.' },
    { slug: 'students', page: MyStudentsPage, label: 'My Students', description: 'Students enrolled in your courses.' },
    { slug: 'requests', page: EnrolmentRequestsPage, label: 'Enrolment Requests', description: 'Students waiting to join your courses.' },
    { slug: 'course-management', label: 'Course Management', description: 'Create and edit courses, topics and lessons.' },
    { slug: 'study-materials', label: 'Study Materials', description: 'Upload and organise notes, slides and videos for your students.' },
    { slug: 'past-papers', label: 'Past Papers', description: 'Share past papers and marking schemes.' },
    { slug: 'assessments', label: 'Assessments', description: 'Create quizzes and tests, then mark them.' },
    { slug: 'student-analytics', label: 'Student Analytics', description: 'Detailed progress and performance insights for each student.' },
    { slug: 'communication', label: 'Communication', description: 'Announcements and messages to your students.' },
  ],
}
