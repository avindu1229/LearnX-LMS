import { CreditCard } from 'lucide-react'
import { Badge } from '../../../components/Badge'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import { formatLkr } from '../../../lib/format'
import type { ApiState } from '../../../lib/useApi'
import type { PricingRow } from '../api/marketplaceApi'

/** All months with their prices. */
export function PriceTable({
  state,
  update,
}: {
  state: ApiState<PricingRow[]>
  update: (id: number, p: number, active: boolean) => Promise<void>
}) {
  return (
    <Card title="Monthly prices" icon={CreditCard}>
      <Loader state={state}>
        {(rows) =>
          rows.length === 0 ? (
            <EmptyState title="No prices yet">Students can register once you add a month.</EmptyState>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Month</th>
                    <th>Price</th>
                    <th>Registrations</th>
                    <th>Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <PriceRow key={r.id} price={r} update={update} />
                  ))}
                </tbody>
              </table>
            </div>
          )
        }
      </Loader>
    </Card>
  )
}

/** The price of one month. Change it or switch it off. */
function PriceRow({
  price,
  update,
}: {
  price: PricingRow
  update: (id: number, p: number, active: boolean) => Promise<void>
}) {
  return (
    <tr>
      <td>{price.label}</td>
      <td>{formatLkr(price.price)}</td>
      <td>{price.registrations}</td>
      <td>
        <Badge value={price.isActive ? 'ACTIVE' : 'ARCHIVED'} label={price.isActive ? 'On sale' : 'Hidden'} />
      </td>
      <td className="row">
        <Button
          variant="ghost"
          className="btn-sm"
          onClick={() => {
            const v = window.prompt('New price (LKR)', String(price.price))
            if (v !== null && v.trim() !== '' && !Number.isNaN(Number(v)))
              void update(price.id, Number(v), price.isActive)
          }}
        >
          Change price
        </Button>
        <Button
          variant="ghost"
          className="btn-sm"
          onClick={() => update(price.id, price.price, !price.isActive)}
        >
          {price.isActive ? 'Hide' : 'Put on sale'}
        </Button>
      </td>
    </tr>
  )
}
