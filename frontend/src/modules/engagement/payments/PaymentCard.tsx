import { Download, Receipt, Upload } from 'lucide-react'
import { useState } from 'react'
import { Badge } from '../../../components/Badge'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { Alert } from '../../../components/Messages'
import { Modal } from '../../../components/Modal'
import { formatDate, formatDateTime, formatLkr } from '../../../lib/format'
import { type Bank, type Payment, paymentsApi } from '../api/paymentsApi'
import { BankBox } from './BankBox'
import { SlipForm } from './SlipForm'

/** One of my payments, with its status and slips. */
export function PaymentCard({ p, bank, onChange }: { p: Payment; bank: Bank | null; onChange: () => void }) {
  const [open, setOpen] = useState(false)
  const canUpload = p.status === 'AWAITING_SLIP' || p.status === 'REJECTED'
  return (
    <Card
      title={
        <>
          {p.reference}{' '}
          <Badge
            value={p.status === 'AWAITING_SLIP' ? 'DRAFT' : p.status}
            label={p.status === 'AWAITING_SLIP' ? 'Waiting for slip' : undefined}
          />
        </>
      }
      icon={Receipt}
      actions={<strong>{formatLkr(p.amount)}</strong>}
    >
      <ul className="list">
        {p.registrations.map((r) => (
          <li key={r.id}>
            <div className="list-main">
              <strong>{r.courseTitle}</strong>
              <small className="muted">{r.period}</small>
            </div>
            <Badge value={r.status} />
          </li>
        ))}
      </ul>
      {p.status === 'REJECTED' && p.rejectionReason ? (
        <Alert>Rejected: {p.rejectionReason}. Please upload a correct slip.</Alert>
      ) : null}
      {p.status === 'PENDING' ? (
        <Alert kind="info">
          Slip received {p.submittedAt ? formatDateTime(p.submittedAt) : ''}. An admin is checking it.
        </Alert>
      ) : null}
      {p.status === 'APPROVED' ? (
        <Alert kind="success">
          Approved{p.verifiedAt ? ` on ${formatDate(p.verifiedAt)}` : ''}. Your courses are open.
        </Alert>
      ) : null}
      {p.slips.length ? (
        <p className="row">
          {p.slips.map((s) => (
            <a key={s.id} href={paymentsApi.slipUrl(p.id, s.id)} target="_blank" rel="noreferrer">
              <Download size={14} /> {s.fileName}
            </a>
          ))}
        </p>
      ) : null}
      {canUpload ? (
        <div className="row" style={{ marginTop: '0.75rem' }}>
          <Button onClick={() => setOpen(true)}>
            <Upload size={16} />
            Upload slip
          </Button>
        </div>
      ) : null}
      <Modal open={open} title={`Upload slip for ${p.reference}`} onClose={() => setOpen(false)}>
        {bank ? <BankBox bank={bank} reference={p.reference} amount={p.amount} /> : null}
        <SlipForm
          payment={p}
          onDone={() => {
            setOpen(false)
            onChange()
          }}
        />
      </Modal>
    </Card>
  )
}
