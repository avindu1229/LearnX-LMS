import { Pencil, Trash2 } from 'lucide-react'
import type { Dispatch, SetStateAction } from 'react'
import { Badge } from '../../../components/Badge'
import { Button } from '../../../components/Button'
import type { Material } from '../api/materialsApi'

/** What MaterialButtons needs. */
type MaterialButtonsProps = {
  material: Material
  setMaterialStatus: (m: Material, status: string) => Promise<void>
  setEditMaterial: Dispatch<SetStateAction<Material | null>>
  archive: (m: Material) => Promise<void>
}

/** The lecturer's buttons for one material. */
export function MaterialButtons({
  material,
  setMaterialStatus,
  setEditMaterial,
  archive,
}: MaterialButtonsProps) {
  return (
    <>
      <Badge value={material.status} />
      {material.kind !== 'LINK' ? <AiReadyBadge material={material} /> : null}
      {material.status === 'DRAFT' ? (
        <Button className="btn-sm" onClick={() => setMaterialStatus(material, 'PUBLISHED')}>
          Publish
        </Button>
      ) : (
        <Button className="btn-sm" variant="secondary" onClick={() => setMaterialStatus(material, 'DRAFT')}>
          Unpublish
        </Button>
      )}
      <button className="icon-btn" aria-label="Edit material" onClick={() => setEditMaterial(material)}>
        <Pencil size={15} />
      </button>
      <button className="icon-btn" aria-label="Remove material" onClick={() => archive(material)}>
        <Trash2 size={15} />
      </button>
    </>
  )
}

/** Shows if the AI has read the text of this material. */
function AiReadyBadge({ material }: { material: Material }) {
  return (
    <Badge
      value={
        material.textStatus === 'INDEXED' ? 'ACTIVE' : material.textStatus === 'FAILED' ? 'REJECTED' : 'DRAFT'
      }
      label={
        material.textStatus === 'INDEXED'
          ? 'AI ready'
          : material.textStatus === 'NO_TEXT'
            ? 'No text'
            : humanText(material.textStatus)
      }
    />
  )
}

/** Turns NO_TEXT into "no text". */
const humanText = (s: string) => (s === 'PENDING' ? 'Reading text…' : s === 'FAILED' ? 'Text failed' : s)
