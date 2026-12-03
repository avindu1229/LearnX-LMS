import type { User } from '../api.ts'
import { AdminUsers } from '../components/AdminUsers.tsx'
import { Shell } from '../components/Shell.tsx'
import { CourseDetails } from './CourseDetails.tsx'
import { Courses } from './Courses.tsx'
import { StudentHome } from './StudentHome.tsx'

export function Dashboard({ user, path, onLogout }: { user: User; path: string; onLogout: () => void }) {
  const isStudent = user.role === 'student'
  let body
  if (path === '/dashboard') {
    body = isStudent ? <StudentHome user={user} /> : (
      <>
        <h1>{user.role === 'admin' ? 'Admin dashboard' : 'Teacher dashboard'}</h1>
        <p className="muted">Signed in as {user.fullName} ({user.email})</p>
        {user.role === 'admin' ? <AdminUsers /> : (
          <section className="panel"><h2>Courses I teach</h2><p>You have no courses yet. Course management is not built yet.</p></section>
        )}
      </>
    )
  } else if (isStudent && path === '/courses') {
    body = <Courses />
  } else if (isStudent && path.startsWith('/courses/')) {
    body = <CourseDetails id={path.slice('/courses/'.length)} />
  } else {
    body = <p className="panel">Page not found.</p>
  }
  return <Shell user={user} onLogout={onLogout}>{body}</Shell>
}
