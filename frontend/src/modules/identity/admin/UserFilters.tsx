import type { Dispatch, SetStateAction } from 'react'
import { SelectField, TextField } from '../../../components/FormFields'

/** What UserFilters needs. */
type UserFiltersProps = {
  update: (changes: Record<string, string>) => void
  search: string
  setSearch: Dispatch<SetStateAction<string>>
  role: string
  status: string
}

/** Search by name, role and status. */
export function UserFilters({ update, search, setSearch, role, status }: UserFiltersProps) {
  return (
    <form
      className="toolbar"
      onSubmit={(e) => {
        e.preventDefault()
        update({ search })
      }}
    >
      <TextField
        label="Search"
        name="search"
        placeholder="Name, email or ID number"
        maxLength={100}
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        onBlur={() => update({ search })}
      />
      <SelectField label="Role" name="role" value={role} onChange={(e) => update({ role: e.target.value })}>
        <option value="">All roles</option>
        <option value="student">Student</option>
        <option value="lecturer">Lecturer</option>
        <option value="admin">Admin</option>
      </SelectField>
      <SelectField
        label="Status"
        name="status"
        value={status}
        onChange={(e) => update({ status: e.target.value })}
      >
        <option value="">All statuses</option>
        <option value="ACTIVE">Active</option>
        <option value="PENDING">Pending</option>
        <option value="SUSPENDED">Suspended</option>
        <option value="DEACTIVATED">Deactivated</option>
      </SelectField>
    </form>
  )
}
