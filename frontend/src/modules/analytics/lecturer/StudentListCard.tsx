import { Users } from 'lucide-react'
import type { Dispatch, SetStateAction } from 'react'
import type { SetURLSearchParams } from 'react-router'
import { Card } from '../../../components/Card'
import { TextField } from '../../../components/FormFields'
import { Loader } from '../../../components/Loader'
import type { ApiState } from '../../../lib/useApi'
import type { ClassStudent } from '../api/classApi'
import { StudentButton } from './StudentButton'

/** What StudentListCard needs. */
type StudentListCardProps = {
  picker: React.ReactNode
  search: string
  setSearch: Dispatch<SetStateAction<string>>
  list: ApiState<ClassStudent[]>
  studentId: number
  setParams: SetURLSearchParams
  cid: number
}

/** The students of the class, with search. */
export function StudentListCard({
  picker,
  search,
  setSearch,
  list,
  studentId,
  setParams,
  cid,
}: StudentListCardProps) {
  return (
    <Card title="Students" icon={Users}>
      <div className="form-row">
        {picker}
        <TextField
          label="Search"
          placeholder="Name or student number"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      <Loader state={list}>
        {(rows) =>
          rows.length === 0 ? (
            <p className="muted">No students.</p>
          ) : (
            <div className="stack-sm mt">
              {rows.map((s) => (
                <StudentButton
                  key={s.studentId}
                  student={s}
                  studentId={studentId}
                  setParams={setParams}
                  cid={cid}
                />
              ))}
            </div>
          )
        }
      </Loader>
    </Card>
  )
}
