import { useEffect, useState, type FormEvent } from 'react'
import { api, type Role, type User } from '../api.ts'
import { Field } from './Field.tsx'

export function AdminUsers() {
  const [users, setUsers] = useState<User[]>([])
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api.listUsers().then(setUsers).catch((e: Error) => setError(e.message))
  }, [])

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const value = (name: string) => String(data.get(name))

    setBusy(true)
    setError('')
    setNotice('')
    try {
      const user = await api.createStaff(value('fullName'), value('email'), value('password'), value('role') as Role)
      setUsers((current) => [...current, user])
      setNotice(`Account created for ${user.fullName}.`)
      form.reset()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <section className="panel">
        <h2>Add a teacher or admin</h2>
        <form className="grid-form" onSubmit={onSubmit}>
          <Field label="Full name" name="fullName" maxLength={100} />
          <Field label="Email" name="email" type="email" maxLength={254} />
          <Field label="Temporary password" name="password" type="password" minLength={8} maxLength={128} autoComplete="new-password" />
          <label className="field">
            <span>Role</span>
            <select name="role">
              <option value="teacher">Teacher</option>
              <option value="admin">Admin</option>
            </select>
          </label>
          <button className="button" disabled={busy}>Create account</button>
        </form>
        {error && <p className="error" role="alert">{error}</p>}
        {notice && <p className="notice" role="status">{notice}</p>}
      </section>

      <section className="panel">
        <h2>All users ({users.length})</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Name</th><th>Email</th><th>Role</th></tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td>{user.fullName}</td>
                  <td>{user.email}</td>
                  <td><span className="badge">{user.role}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}
