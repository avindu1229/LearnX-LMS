import { Plus } from 'lucide-react'
import type { Dispatch, SetStateAction } from 'react'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { TextField } from '../../../components/FormFields'

/** What AddPriceCard needs. */
type AddPriceCardProps = {
  add: (e: React.FormEvent) => Promise<void>
  period: string
  setPeriod: Dispatch<SetStateAction<string>>
  price: string
  setPrice: Dispatch<SetStateAction<string>>
  busy: boolean
}

/** Open the course for one more month. */
export function AddPriceCard({ add, period, setPeriod, price, setPrice, busy }: AddPriceCardProps) {
  return (
    <Card title="Add a month" icon={Plus}>
      <form className="row" onSubmit={add} style={{ alignItems: 'end' }}>
        <TextField
          label="Month"
          type="month"
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
          required
        />
        <TextField
          label="Price (LKR)"
          type="number"
          min={0}
          step="50"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          required
        />
        <Button loading={busy}>Add price</Button>
      </form>
    </Card>
  )
}
