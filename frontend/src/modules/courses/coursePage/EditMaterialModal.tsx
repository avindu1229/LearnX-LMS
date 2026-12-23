import type { Dispatch, SetStateAction } from 'react'
import { Modal } from '../../../components/Modal'
import type { ApiState } from '../../../lib/useApi'
import type { CourseDetail } from '../api/coursesApi'
import type { Material } from '../api/materialsApi'
import { EditMaterialForm } from './EditMaterialForm'

/** What EditMaterialModal needs. */
type EditMaterialModalProps = {
  editMaterial: Material | null
  setEditMaterial: Dispatch<SetStateAction<Material | null>>
  course: CourseDetail
  materials: ApiState<Material[]>
}

/** The window to change a material. */
export function EditMaterialModal({
  editMaterial,
  setEditMaterial,
  course,
  materials,
}: EditMaterialModalProps) {
  return (
    <Modal open={editMaterial !== null} title="Edit material" onClose={() => setEditMaterial(null)}>
      {editMaterial ? (
        <EditMaterialForm
          m={editMaterial}
          topics={course.topics}
          onSaved={() => {
            setEditMaterial(null)
            materials.reload()
          }}
        />
      ) : null}
    </Modal>
  )
}
