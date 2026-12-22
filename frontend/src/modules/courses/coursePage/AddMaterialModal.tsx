import type { Dispatch, SetStateAction } from 'react'
import { Modal } from '../../../components/Modal'
import type { ApiState } from '../../../lib/useApi'
import type { CourseDetail, Topic } from '../api/coursesApi'
import type { Material } from '../api/materialsApi'
import { AddMaterialForm } from './AddMaterialForm'

/** What AddMaterialModal needs. */
type AddMaterialModalProps = {
  adding: Topic | null
  setAdding: Dispatch<SetStateAction<Topic | null>>
  course: CourseDetail
  materials: ApiState<Material[]>
  onChange: () => void
}

/** The window to add a material. */
export function AddMaterialModal({ adding, setAdding, course, materials, onChange }: AddMaterialModalProps) {
  return (
    <Modal
      open={adding !== null}
      title={`Add material${adding ? ` to ${adding.name}` : ''}`}
      onClose={() => setAdding(null)}
      wide
    >
      {adding ? (
        <AddMaterialForm
          courseId={course.id}
          topic={adding}
          onSaved={() => {
            setAdding(null)
            materials.reload()
            onChange()
          }}
        />
      ) : null}
    </Modal>
  )
}
