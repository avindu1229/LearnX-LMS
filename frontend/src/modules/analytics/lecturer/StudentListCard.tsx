import { Users } from 'lucide-react'
import { Card } from '../../../components/Card'
import { TextField } from '../../../components/FormFields'
import { Loader } from '../../../components/Loader'
import type { ApiState } from '../../../lib/useApi'
import type { ClassStudent } from '../api/classApi'
import { StudentButton } from './StudentButton'

/** What StudentListCard needs. */
type StudentListCardProps = {
  list: ApiState<ClassStudent[]>
  search: string
  setSearch: (text: string) => void
  chosen: number
  choose: (studentId: number) => void
}

/** The students of the class with search, the weakest first. */
export function StudentListCard({ list, search, setSearch, chosen, choose }: StudentListCardProps) {
  return (
    <Card title="Students, weakest first" icon={Users}>
      <TextField
        label="Search"
        type="search"
        placeholder="Name or student number"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <Loader state={list}>
        {(rows) =>
          rows.length === 0 ? (
            <p className="muted">{search ? 'No student has this name or number.' : 'No students yet.'}</p>
          ) : (
            <div className="people long">
              {rows.map((s) => (
                <StudentButton
                  key={s.studentId}
                  student={s}
                  chosen={s.studentId === chosen}
                  onClick={() => choose(s.studentId)}
                />
              ))}
            </div>
          )
        }
      </Loader>
    </Card>
  )
}
