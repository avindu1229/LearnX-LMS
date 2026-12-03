import type { User } from '../api.ts'
import { AdminUsers } from '../components/AdminUsers.tsx'

const titles = { student: 'Student dashboard', teacher: 'Teacher dashboard', admin: 'Admin dashboard' }

export function Dashboard({ user, onLogout }: { user: User; onLogout: () => void }) {
  return (
    <>
      <header className="topbar">
        <span className="brand">LearnX</span>
        <nav>
          <span className="badge">{user.role}</span>
          <button className="button secondary" onClick={onLogout}>Log out</button>
        </nav>
      </header>
      <main className="dashboard">
        <h1>{titles[user.role]}</h1>
        <p className="muted">Signed in as {user.fullName} ({user.email})</p>
        {user.role === 'admin' && <AdminUsers />}
        {user.role === 'student' && (
          <section className="panel">
            <h2>My courses</h2>
            <p>You have no courses yet. Course management is not built yet.</p>
          </section>
        )}
        {user.role === 'teacher' && (
          <section className="panel">
            <h2>Courses I teach</h2>
            <p>You have no courses yet. Course management is not built yet.</p>
          </section>
        )}
      </main>
    </>
  )
}
