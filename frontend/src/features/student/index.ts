import type { RoleModule } from '../../shared/types.ts'
import { AvailableCourses } from './AvailableCourses.tsx'
import { StudentDashboard } from './StudentDashboard.tsx'

// Add `page: SomeComponent` to a nav entry to turn its Coming Soon page into a real page.
export const studentModule: RoleModule = {
  role: 'student',
  base: '/student',
  nav: [
    { slug: '', page: StudentDashboard, label: 'Dashboard', description: 'Your learning overview.' },
    { slug: 'courses', page: AvailableCourses, label: 'Available Courses', description: 'Courses you can ask to join.' },
    { slug: 'my-courses', label: 'My Courses', description: 'Your enrolled courses with lessons and progress.' },
    { slug: 'study-materials', label: 'Study Materials', description: 'Notes, slides and videos for your courses.' },
    { slug: 'past-papers', label: 'Past Papers', description: 'Practice with past papers and marking schemes.' },
    { slug: 'assessments', label: 'Assessments', description: 'Quizzes and tests, with your results.' },
    { slug: 'ai-learning', label: 'AI Learning', description: 'Personalised study suggestions and an AI study helper.' },
    { slug: 'progress', label: 'Progress Analytics', description: 'Charts of your progress and performance over time.' },
    { slug: 'notifications', label: 'Notifications', description: 'Announcements and reminders in one place.' },
  ],
}
