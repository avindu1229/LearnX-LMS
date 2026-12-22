import { Trash2 } from 'lucide-react'
import { Badge } from '../../../components/Badge'
import { Button } from '../../../components/Button'
import { formatLkr } from '../../../lib/format'
import type { CartItem } from '../api/marketplaceApi'

/** One course in the cart. */
export function CartRow({ item, remove }: { item: CartItem; remove: (id: number) => Promise<void> }) {
  return (
    <tr>
      <td>
        <strong>{item.courseTitle}</strong>
        <br />
        <small className="muted">{item.courseCode}</small>
      </td>
      <td>{item.periodLabel}</td>
      <td>
        {formatLkr(item.price)}
        {item.priceChanged ? (
          <>
            {' '}
            <Badge value="PENDING" label="Price changed" />
          </>
        ) : null}
      </td>
      <td>
        <Button variant="ghost" className="btn-sm" onClick={() => remove(item.id)}>
          <Trash2 size={14} />
          Remove
        </Button>
      </td>
    </tr>
  )
}
