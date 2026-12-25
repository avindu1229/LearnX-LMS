import { Search } from 'lucide-react'
import type { Dispatch, SetStateAction } from 'react'
import { Button } from '../../../components/Button'
import { SelectField, TextField } from '../../../components/FormFields'

/** What PaymentFilters needs. */
type PaymentFiltersProps = {
  setPage: Dispatch<SetStateAction<number>>
  setApplied: Dispatch<SetStateAction<string>>
  search: string
  status: string
  setStatus: Dispatch<SetStateAction<string>>
  setSearch: Dispatch<SetStateAction<string>>
}

/** Search payments by status, name or reference. */
export function PaymentFilters({
  setPage,
  setApplied,
  search,
  status,
  setStatus,
  setSearch,
}: PaymentFiltersProps) {
  return (
    <form
      className="row"
      style={{ alignItems: 'end' }}
      onSubmit={(e) => {
        e.preventDefault()
        setPage(1)
        setApplied(search.trim())
      }}
    >
      <SelectField
        label="Status"
        value={status}
        onChange={(e) => {
          setPage(1)
          setStatus(e.target.value)
        }}
      >
        <option value="">All</option>
        <option value="PENDING">Waiting for review</option>
        <option value="AWAITING_SLIP">Enrolled, no slip yet</option>
        <option value="APPROVED">Approved</option>
        <option value="REJECTED">Rejected</option>
        <option value="CANCELLED">Cancelled</option>
      </SelectField>
      <TextField
        label="Search"
        placeholder="Reference, name or student number"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <Button variant="secondary">
        <Search size={16} />
        Search
      </Button>
    </form>
  )
}
