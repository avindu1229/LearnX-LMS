import { Plus } from 'lucide-react'
import { type FormEvent, useState } from 'react'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { TextField } from '../../../components/FormFields'
import { notify } from '../../../lib/notify'
import { errorMessage } from '../../../lib/useApi'
import { packageKinds, type PackageKind, packagesApi } from '../api/packagesApi'
import { Choices } from '../shared/Choices'

/** The form for a new package, for example a paper class. */
export function AddPackageCard({ courseId, onAdded }: { courseId: number; onAdded: () => void }) {
  const [kind, setKind] = useState<PackageKind>('REVISION')
  const [name, setName] = useState('Revision class')
  const [busy, setBusy] = useState(false)

  /** A click on a type also fills in its usual name. */
  const chooseKind = (value: PackageKind) => {
    setKind(value)
    setName(value === 'OTHER' ? '' : (packageKinds.find((k) => k.value === value)?.label ?? ''))
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      await packagesApi.create(courseId, kind, name)
      notify.success(`${name} added.`)
      onAdded()
    } catch (err) {
      notify.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card title="Add a package" icon={Plus}>
      <form className="form" onSubmit={submit}>
        <Choices label="Type" value={kind} options={packageKinds} onChange={chooseKind} />
        <TextField
          label="Name"
          name="packageName"
          required
          minLength={2}
          maxLength={100}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <div className="form-actions">
          <Button type="submit" loading={busy}>
            Add package
          </Button>
        </div>
      </form>
    </Card>
  )
}
