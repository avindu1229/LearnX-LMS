import { Pencil, Trash2 } from 'lucide-react'
import { Button } from '../../../components/Button'
import type { Material } from '../api/materialsApi'

/** What MaterialButtons needs. */
type MaterialButtonsProps = {
  material: Material
  onStatus: (status: 'PUBLISHED' | 'DRAFT') => void
  onEdit: () => void
  onRemove: () => void
}

/** The lecturer's buttons for one material. */
export function MaterialButtons({ material, onStatus, onEdit, onRemove }: MaterialButtonsProps) {
  return (
    <>
      {material.status === 'DRAFT' ? (
        <Button className="btn-sm" onClick={() => onStatus('PUBLISHED')}>
          Publish
        </Button>
      ) : (
        <Button className="btn-sm" variant="secondary" onClick={() => onStatus('DRAFT')}>
          Unpublish
        </Button>
      )}
      <button className="icon-btn" aria-label="Edit material" title="Edit material" onClick={onEdit}>
        <Pencil size={15} />
      </button>
      <button className="icon-btn" aria-label="Remove material" title="Remove material" onClick={onRemove}>
        <Trash2 size={15} />
      </button>
    </>
  )
}
