import {
  BadgeCheck,
  CheckCircle2,
  CreditCard,
  Download,
  Landmark,
  Plus,
  Receipt,
  Search,
  ShoppingCart,
  Store,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Modal } from '../../components/Modal'
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  Loader,
  PageHeader,
  Pagination,
  SelectField,
  StatCard,
  TextArea,
  TextField,
} from '../../components/ui'
import { formatDate, formatDateTime, formatLkr } from '../../lib/format'
import { notify } from '../../lib/notify'
import { errorMessage, useApi } from '../../lib/useApi'
import { engagementApi, type Bank, type CatalogCourse, type Payment } from './api'

/* ---------- Lecturer: monthly prices for one course (shown as a tab on the course page) ---------- */

/** Lecturer sets a price for each month (period YYYY-MM). Students can only buy active months. */
export function PricingPanel({ courseId }: { courseId: number }) {
  const state = useApi(() => engagementApi.pricing(courseId), [courseId])
  const [period, setPeriod] = useState(() => new Date().toISOString().slice(0, 7))
  const [price, setPrice] = useState('2500')
  const [busy, setBusy] = useState(false)

  const add = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      state.setData(await engagementApi.addPricing(courseId, period, Number(price)))
      notify.success('Price added')
    } catch (err) {
      notify.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }
  const update = async (id: number, p: number, active: boolean) => {
    try {
      state.setData(await engagementApi.updatePricing(id, p, active))
      notify.success('Price updated')
    } catch (err) {
      notify.error(errorMessage(err))
    }
  }

  return (
    <div className="stack">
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
                      <tr key={r.id}>
                        <td>{r.label}</td>
                        <td>{formatLkr(r.price)}</td>
                        <td>{r.registrations}</td>
                        <td>
                          <Badge
                            value={r.isActive ? 'ACTIVE' : 'ARCHIVED'}
                            label={r.isActive ? 'On sale' : 'Hidden'}
                          />
                        </td>
                        <td className="row">
                          <Button
                            variant="ghost"
                            className="btn-sm"
                            onClick={() => {
                              const v = window.prompt('New price (LKR)', String(r.price))
                              if (v !== null && v.trim() !== '' && !Number.isNaN(Number(v)))
                                void update(r.id, Number(v), r.isActive)
                            }}
                          >
                            Change price
                          </Button>
                          <Button
                            variant="ghost"
                            className="btn-sm"
                            onClick={() => update(r.id, r.price, !r.isActive)}
                          >
                            {r.isActive ? 'Hide' : 'Put on sale'}
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          }
        </Loader>
      </Card>
    </div>
  )
}

/* ---------- Student: course marketplace ---------- */

function CatalogCard({ course, onAdded }: { course: CatalogCourse; onAdded: () => void }) {
  const [pricingId, setPricingId] = useState(course.periods[0]?.pricingId ?? 0)
  const [busy, setBusy] = useState(false)
  const chosen = course.periods.find((p) => p.pricingId === pricingId)
  const add = async () => {
    setBusy(true)
    try {
      await engagementApi.addToCart(pricingId)
      notify.success(`${course.title} added to your cart`)
      onAdded()
    } catch (e) {
      notify.error(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Card className="exam-card">
      <div className="row-between">
        <span className="muted">
          {course.courseCode}
          {course.subject ? ` · ${course.subject.name}` : ''}
        </span>
        {course.myStatus !== 'NONE' ? (
          <Badge
            value={
              course.myStatus === 'ACTIVE'
                ? 'ACTIVE'
                : course.myStatus === 'PENDING'
                  ? 'PENDING'
                  : 'SCHEDULED'
            }
            label={
              course.myStatus === 'ACTIVE'
                ? 'Registered'
                : course.myStatus === 'PENDING'
                  ? 'Payment pending'
                  : 'In cart'
            }
          />
        ) : null}
      </div>
      <h3 style={{ margin: '0.4rem 0' }}>{course.title}</h3>
      <p className="muted" style={{ margin: 0 }}>
        {course.lecturer.fullName} · {course.topicCount} topics
      </p>
      {course.description ? <p style={{ marginTop: '0.5rem' }}>{course.description}</p> : null}
      {course.periods.length === 0 ? (
        <p className="muted">Not open for registration yet.</p>
      ) : (
        <div className="row" style={{ alignItems: 'end', marginTop: '0.75rem' }}>
          <SelectField label="Month" value={pricingId} onChange={(e) => setPricingId(Number(e.target.value))}>
            {course.periods.map((p) => (
              <option key={p.pricingId} value={p.pricingId}>
                {p.label} · {formatLkr(p.price)}
              </option>
            ))}
          </SelectField>
          <Button onClick={add} loading={busy} disabled={!chosen}>
            <ShoppingCart size={16} />
            Add to cart
          </Button>
        </div>
      )}
    </Card>
  )
}

export function MarketplacePage() {
  const [search, setSearch] = useState('')
  const [applied, setApplied] = useState('')
  const [page, setPage] = useState(1)
  const state = useApi(() => engagementApi.catalog({ search: applied || undefined, page }), [applied, page])
  return (
    <>
      <PageHeader
        title="Course marketplace"
        subtitle="Pick a course and the month you want, add it to your cart, then pay by bank transfer."
        actions={
          <Link className="btn btn-secondary" to="/student/cart">
            <ShoppingCart size={16} />
            My cart
          </Link>
        }
      />
      <form
        className="row"
        style={{ marginBottom: '1rem', alignItems: 'end' }}
        onSubmit={(e) => {
          e.preventDefault()
          setPage(1)
          setApplied(search.trim())
        }}
      >
        <TextField
          label="Search"
          placeholder="Course name, code or subject"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Button variant="secondary">
          <Search size={16} />
          Search
        </Button>
      </form>
      <Loader state={state}>
        {(data) =>
          data.items.length === 0 ? (
            <Card>
              <EmptyState title="No courses found" icon={Store}>
                Try another search.
              </EmptyState>
            </Card>
          ) : (
            <>
              <div className="grid-3">
                {data.items.map((c) => (
                  <CatalogCard key={c.id} course={c} onAdded={state.reload} />
                ))}
              </div>
              <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPage={setPage} />
            </>
          )
        }
      </Loader>
    </>
  )
}

/* ---------- Student: cart and checkout ---------- */

function BankBox({ bank, reference, amount }: { bank: Bank; reference: string; amount: number }) {
  return (
    <div className="stack-sm">
      <p>
        Transfer <strong>{formatLkr(amount)}</strong> to this account and write the reference{' '}
        <strong>{reference}</strong> in the transfer note.
      </p>
      <div className="table-wrap">
        <table>
          <tbody>
            <tr>
              <th>Bank</th>
              <td>{bank.bankName}</td>
            </tr>
            <tr>
              <th>Branch</th>
              <td>{bank.branch}</td>
            </tr>
            <tr>
              <th>Account name</th>
              <td>{bank.accountName}</td>
            </tr>
            <tr>
              <th>Account number</th>
              <td>{bank.accountNumber}</td>
            </tr>
            <tr>
              <th>Reference</th>
              <td>
                <strong>{reference}</strong>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="muted">
        Then upload your payment slip on the My payments page. An admin checks it, and the course opens when
        it is approved.
      </p>
    </div>
  )
}

export function CartPage() {
  const state = useApi(engagementApi.cart, [])
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState<{ payment: Payment; bank: Bank } | null>(null)

  const remove = async (id: number) => {
    try {
      state.setData(await engagementApi.removeFromCart(id))
    } catch (e) {
      notify.error(errorMessage(e))
    }
  }
  const checkout = async () => {
    setBusy(true)
    try {
      const r = await engagementApi.checkout()
      setDone(r)
      notify.success('Registration created')
      state.reload()
    } catch (e) {
      notify.error(errorMessage(e))
      state.reload()
    } finally {
      setBusy(false)
    }
  }

  if (done)
    return (
      <>
        <PageHeader
          title="Almost done"
          subtitle="Your registration is saved. Pay by bank transfer to finish."
        />
        <Card title="Bank transfer details" icon={Landmark}>
          <BankBox bank={done.bank} reference={done.payment.reference} amount={done.payment.amount} />
          <div className="row" style={{ marginTop: '1rem' }}>
            <Link className="btn btn-primary" to="/student/payments">
              <Upload size={16} />
              Upload payment slip
            </Link>
          </div>
        </Card>
      </>
    )

  return (
    <>
      <PageHeader
        title="Cart & checkout"
        subtitle="Check your courses, then confirm to get your bank transfer reference."
      />
      <Loader state={state}>
        {(cart) =>
          cart.items.length === 0 ? (
            <Card>
              <EmptyState title="Your cart is empty" icon={ShoppingCart}>
                <Link to="/student/register-courses">Browse courses</Link>
              </EmptyState>
            </Card>
          ) : (
            <Card title="Your cart" icon={ShoppingCart}>
              {cart.items.some((i) => i.priceChanged) ? (
                <Alert kind="warning">
                  A price changed after you added it. Remove that course and add it again to see the new
                  price.
                </Alert>
              ) : null}
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Course</th>
                      <th>Month</th>
                      <th>Price</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {cart.items.map((i) => (
                      <tr key={i.id}>
                        <td>
                          <strong>{i.courseTitle}</strong>
                          <br />
                          <small className="muted">{i.courseCode}</small>
                        </td>
                        <td>{i.periodLabel}</td>
                        <td>
                          {formatLkr(i.price)}
                          {i.priceChanged ? (
                            <>
                              {' '}
                              <Badge value="PENDING" label="Price changed" />
                            </>
                          ) : null}
                        </td>
                        <td>
                          <Button variant="ghost" className="btn-sm" onClick={() => remove(i.id)}>
                            <Trash2 size={14} />
                            Remove
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <th colSpan={2}>Total</th>
                      <th colSpan={2}>{formatLkr(cart.total)}</th>
                    </tr>
                  </tfoot>
                </table>
              </div>
              <div className="row" style={{ marginTop: '1rem', justifyContent: 'flex-end' }}>
                <Button onClick={checkout} loading={busy} disabled={cart.items.some((i) => i.priceChanged)}>
                  <CheckCircle2 size={16} />
                  Confirm registration
                </Button>
              </div>
            </Card>
          )
        }
      </Loader>
    </>
  )
}

/* ---------- Student: my payments ---------- */

const methods = [
  ['BANK_TRANSFER', 'Bank transfer'],
  ['ONLINE_TRANSFER', 'Online transfer'],
  ['CASH_DEPOSIT', 'Cash deposit'],
] as const

function SlipForm({ payment, onDone }: { payment: Payment; onDone: () => void }) {
  const [file, setFile] = useState<File | null>(null)
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [method, setMethod] = useState('BANK_TRANSFER')
  const [amount, setAmount] = useState(String(payment.amount))
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!file) {
      notify.error('Choose the slip file (PDF, JPG or PNG).')
      return
    }
    const form = new FormData()
    form.append('file', file)
    form.append('paymentDate', date)
    form.append('paymentMethod', method)
    form.append('amount', amount)
    if (note.trim()) form.append('note', note.trim())
    setBusy(true)
    try {
      await engagementApi.uploadSlip(payment.id, form)
      notify.success('Slip uploaded. An admin will check it soon.')
      onDone()
    } catch (err) {
      notify.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }
  return (
    <form className="stack" onSubmit={submit}>
      <div className="field">
        <label htmlFor="slip">Payment slip</label>
        <input
          id="slip"
          type="file"
          accept=".pdf,.jpg,.jpeg,.png"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
      </div>
      <div className="row">
        <TextField
          label="Payment date"
          type="date"
          value={date}
          max={new Date().toISOString().slice(0, 10)}
          onChange={(e) => setDate(e.target.value)}
          required
        />
        <SelectField label="Method" value={method} onChange={(e) => setMethod(e.target.value)}>
          {methods.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </SelectField>
        <TextField
          label="Amount paid (LKR)"
          type="number"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          required
        />
      </div>
      <TextField
        label="Note (optional)"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        maxLength={300}
      />
      <Button loading={busy}>
        <Upload size={16} />
        Upload slip
      </Button>
    </form>
  )
}

function PaymentCard({ p, bank, onChange }: { p: Payment; bank: Bank | null; onChange: () => void }) {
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
            <a key={s.id} href={engagementApi.slipUrl(p.id, s.id)} target="_blank" rel="noreferrer">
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

export function PaymentsPage() {
  const state = useApi(engagementApi.myPayments, [])
  const bank = useApi(engagementApi.bank, [])
  return (
    <>
      <PageHeader
        title="My payments"
        subtitle="Upload slips, see what is approved, and why a slip was rejected."
      />
      <Loader state={state}>
        {(rows) =>
          rows.length === 0 ? (
            <Card>
              <EmptyState title="No payments yet" icon={Receipt}>
                <Link to="/student/register-courses">Find a course</Link>
              </EmptyState>
            </Card>
          ) : (
            <div className="stack">
              {rows.map((p) => (
                <PaymentCard key={p.id} p={p} bank={bank.data} onChange={state.reload} />
              ))}
            </div>
          )
        }
      </Loader>
    </>
  )
}

/* ---------- Admin: payment verification ---------- */

function PaymentReview({ id, onDone }: { id: number; onDone: () => void }) {
  const state = useApi(() => engagementApi.adminPayment(id), [id])
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState<'' | 'approve' | 'reject'>('')
  const act = async (kind: 'approve' | 'reject') => {
    setBusy(kind)
    try {
      if (kind === 'approve') await engagementApi.approve(id)
      else await engagementApi.reject(id, reason.trim())
      notify.success(
        kind === 'approve'
          ? 'Approved. The student can open the course now.'
          : 'Rejected. The student was told why.',
      )
      onDone()
    } catch (e) {
      notify.error(errorMessage(e))
    } finally {
      setBusy('')
    }
  }
  return (
    <Loader state={state}>
      {({ payment: p, history }) => (
        <div className="stack">
          <div className="row-between">
            <strong>
              {p.student?.fullName}{' '}
              {p.student?.studentNumber ? <span className="muted">({p.student.studentNumber})</span> : null}
            </strong>
            <Badge value={p.status} />
          </div>
          <div className="table-wrap">
            <table>
              <tbody>
                <tr>
                  <th>Reference</th>
                  <td>{p.reference}</td>
                </tr>
                <tr>
                  <th>Amount due</th>
                  <td>{formatLkr(p.amount)}</td>
                </tr>
                <tr>
                  <th>Method</th>
                  <td>{p.paymentMethod ?? '-'}</td>
                </tr>
                <tr>
                  <th>Paid on</th>
                  <td>{p.paymentDate ? formatDate(p.paymentDate) : '-'}</td>
                </tr>
                <tr>
                  <th>Courses</th>
                  <td>{p.registrations.map((r) => `${r.courseTitle} (${r.period})`).join(', ')}</td>
                </tr>
              </tbody>
            </table>
          </div>
          {p.slips.length ? (
            <p className="row">
              {p.slips.map((s) => (
                <a
                  key={s.id}
                  className="btn btn-secondary btn-sm"
                  href={engagementApi.slipUrl(p.id, s.id)}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Download size={14} />
                  Open slip: {s.fileName}
                </a>
              ))}
            </p>
          ) : (
            <p className="muted">No slip uploaded yet.</p>
          )}
          {history.length ? (
            <ul className="list">
              {history.map((h, i) => (
                <li key={i}>
                  <div className="list-main">
                    <strong>{h.action}</strong>
                    <small className="muted">
                      {h.by} · {formatDateTime(h.at)}
                      {h.reason ? ` · ${h.reason}` : ''}
                    </small>
                  </div>
                </li>
              ))}
            </ul>
          ) : null}
          {p.status === 'PENDING' ? (
            <>
              <TextArea
                label="Reason (needed to reject)"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                maxLength={500}
                rows={2}
              />
              <div className="row">
                <Button onClick={() => act('approve')} loading={busy === 'approve'}>
                  <BadgeCheck size={16} />
                  Approve
                </Button>
                <Button
                  variant="danger"
                  onClick={() => act('reject')}
                  loading={busy === 'reject'}
                  disabled={reason.trim().length < 5}
                >
                  <XCircle size={16} />
                  Reject
                </Button>
              </div>
            </>
          ) : null}
        </div>
      )}
    </Loader>
  )
}

export function AdminPaymentsPage() {
  const [status, setStatus] = useState('PENDING')
  const [search, setSearch] = useState('')
  const [applied, setApplied] = useState('')
  const [page, setPage] = useState(1)
  const [openId, setOpenId] = useState(0)
  const state = useApi(
    () => engagementApi.adminPayments({ status: status || undefined, search: applied || undefined, page }),
    [status, applied, page],
  )
  return (
    <>
      <PageHeader
        title="Payment verification"
        subtitle="Check each slip against the bank statement, then approve or reject it."
      />
      <Loader state={state}>
        {({ counts, page: data }) => (
          <div className="stack">
            <div className="grid-3">
              <StatCard label="Waiting for review" value={counts.pending} tone="amber" icon={Receipt} />
              <StatCard label="Approved today" value={counts.approvedToday} tone="green" icon={BadgeCheck} />
              <StatCard label="Rejected" value={counts.rejected} tone="red" icon={XCircle} />
              <StatCard label="Waiting for slip" value={counts.awaitingSlip} tone="sky" icon={Upload} />
            </div>
            <Card>
              <form
                className="row"
                style={{ alignItems: 'end' }}
                onSubmit={(e) => {
                  e.preventDefault()
                  setPage(1)
                  setApplied(search.trim())
                }}
              >
                <SelectField
                  label="Status"
                  value={status}
                  onChange={(e) => {
                    setPage(1)
                    setStatus(e.target.value)
                  }}
                >
                  <option value="">All</option>
                  <option value="PENDING">Waiting for review</option>
                  <option value="AWAITING_SLIP">Waiting for slip</option>
                  <option value="APPROVED">Approved</option>
                  <option value="REJECTED">Rejected</option>
                </SelectField>
                <TextField
                  label="Search"
                  placeholder="Reference, name or student number"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <Button variant="secondary">
                  <Search size={16} />
                  Search
                </Button>
              </form>
              {data.items.length === 0 ? (
                <EmptyState title="Nothing here" icon={CheckCircle2}>
                  No payments match.
                </EmptyState>
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Reference</th>
                        <th>Student</th>
                        <th>Amount</th>
                        <th>Submitted</th>
                        <th>Status</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {data.items.map((p) => (
                        <tr key={p.id}>
                          <td>{p.reference}</td>
                          <td>
                            {p.student?.fullName}
                            <br />
                            <small className="muted">{p.student?.studentNumber}</small>
                          </td>
                          <td>{formatLkr(p.amount)}</td>
                          <td>{p.submittedAt ? formatDateTime(p.submittedAt) : '-'}</td>
                          <td>
                            <Badge value={p.status} />
                          </td>
                          <td>
                            <Button variant="secondary" className="btn-sm" onClick={() => setOpenId(p.id)}>
                              Review
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPage={setPage} />
            </Card>
          </div>
        )}
      </Loader>
      <Modal open={openId > 0} wide title="Review payment" onClose={() => setOpenId(0)}>
        {openId > 0 ? (
          <PaymentReview
            id={openId}
            onDone={() => {
              setOpenId(0)
              state.reload()
            }}
          />
        ) : null}
      </Modal>
    </>
  )
}
