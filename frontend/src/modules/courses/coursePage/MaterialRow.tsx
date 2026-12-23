import { CheckCircle2, type LucideIcon } from 'lucide-react'
import type { Dispatch, SetStateAction } from 'react'
import type { SetURLSearchParams } from 'react-router'
import { Button } from '../../../components/Button'
import { formatDate } from '../../../lib/format'
import type { Material } from '../api/materialsApi'
import { langLabel } from '../materials/materialLook'
import { MaterialButtons } from './MaterialButtons'

/** What MaterialRow needs. */
type MaterialRowProps = {
  material: Material
  Icon: LucideIcon
  setParams: SetURLSearchParams
  manage: boolean
  setMaterialStatus: (m: Material, status: string) => Promise<void>
  setEditMaterial: Dispatch<SetStateAction<Material | null>>
  archive: (m: Material) => Promise<void>
}

/** One material in a topic. */
export function MaterialRow({
  material,
  Icon,
  setParams,
  manage,
  setMaterialStatus,
  setEditMaterial,
  archive,
}: MaterialRowProps) {
  return (
    <div className={`material ${material.isCompleted ? 'done' : ''}`}>
      <MaterialInfo material={material} Icon={Icon} setParams={setParams} />
      <span className="row">
        {manage ? (
          <MaterialButtons
            material={material}
            setMaterialStatus={setMaterialStatus}
            setEditMaterial={setEditMaterial}
            archive={archive}
          />
        ) : (
          <Button
            className="btn-sm"
            variant="secondary"
            onClick={() => setParams({ material: String(material.id) })}
          >
            Open
          </Button>
        )}
      </span>
    </div>
  )
}

/** The icon, the title and the details of a material. */
function MaterialInfo({
  material,
  Icon,
  setParams,
}: {
  material: Material
  Icon: LucideIcon
  setParams: SetURLSearchParams
}) {
  return (
    <span className="row" style={{ minWidth: 0, flex: 1 }}>
      <span className="material-icon">
        {material.isCompleted ? <CheckCircle2 size={17} color="var(--green)" /> : <Icon size={17} />}
      </span>
      <span style={{ display: 'grid', minWidth: 0 }}>
        <button className="link-btn" onClick={() => setParams({ material: String(material.id) })}>
          <strong>{material.title}</strong>
        </button>
        <span className="muted small">
          {material.kind === 'FILE' ? material.fileName : material.kind === 'LINK' ? 'Web link' : 'Note'} ·{' '}
          {langLabel(material.language)} · {formatDate(material.uploadedAt)}
        </span>
      </span>
    </span>
  )
}
