import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { Alert, Badge, Button, Card, EmptyState, Loader, PageHeader, TextField } from '../../components/ui'
import { formatDateTime } from '../../lib/format'
import { useApi } from '../../lib/useApi'
import {
  paymentsApi,
  registrationApi,
  type CatalogCourse,
  type PaymentSubmission,
} from './api'

function formatLkr(amount: number) {
  return `LKR ${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export function CourseRegistrationPage() {
  const [search, setSearch] = useState('')
  const [cart, setCart] = useState<CatalogCourse[]>([])
  const [paymentRef, setPaymentRef] = useState('')
  const [slipFile, setSlipFile] = useState<File | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const [resubmitId, setResubmitId] = useState<number | null>(null)
  const [resubmitRef, setResubmitRef] = useState('')
  const [resubmitFile, setResubmitFile] = useState<File | null>(null)
  const [resubmitting, setResubmitting] = useState(false)

  const catalogState = useApi(() => registrationApi.catalog(search), [search])
  const instructionsState = useApi(registrationApi.instructions, [])
  const enrollmentsState = useApi(registrationApi.enrollments, [])
  const paymentsState = useApi(paymentsApi.mine, [])

  const inCart = (id: number) => cart.some((c) => c.id === id)
  const toggleCart = (course: CatalogCourse) => {
    setCart((prev) => (prev.some((c) => c.id === course.id) ? prev.filter((c) => c.id !== course.id) : [...prev, course]))
  }

  const cartTotal = cart.reduce((sum, c) => sum + c.priceLkr, 0)

  const handleCheckout = async (e: FormEvent) => {
    e.preventDefault()
    if (cart.length === 0) return setError('Add at least one course to your cart.')
    if (!slipFile) return setError('Please attach your bank transfer slip (JPG, PNG, WEBP, or PDF).')
    if (slipFile.size > 5 * 1024 * 1024) return setError('Payment slip must be 5 MB or smaller.')

    setSubmitting(true)
    setError(null)
    setMessage(null)
    try {
      const form = new FormData()
      for (const c of cart) form.append('courseIds', String(c.id))
      if (paymentRef.trim()) form.append('paymentReference', paymentRef.trim())
      form.append('slip', slipFile)

      const res = await registrationApi.checkout(form)
      setMessage(`Registration submitted! Payment #${res.paymentId} (${formatLkr(res.totalAmountLkr)}) is pending verification.`)
      setCart([])
      setPaymentRef('')
      setSlipFile(null)
      catalogState.reload()
      enrollmentsState.reload()
      paymentsState.reload()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit registration.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleResubmit = async (e: FormEvent, payment: PaymentSubmission) => {
    e.preventDefault()
    if (!resubmitFile) return setError('Please attach a new payment slip to resubmit.')
    if (resubmitFile.size > 5 * 1024 * 1024) return setError('Payment slip must be 5 MB or smaller.')

    setResubmitting(true)
    setError(null)
    setMessage(null)
    try {
      const form = new FormData()
      if (resubmitRef.trim()) form.append('paymentReference', resubmitRef.trim())
      form.append('slip', resubmitFile)

      const res = await registrationApi.resubmit(payment.id, form)
      setMessage(`Resubmitted payment as #${res.paymentId}. It is now pending verification.`)
      setResubmitId(null)
      setResubmitRef('')
      setResubmitFile(null)
      enrollmentsState.reload()
      paymentsState.reload()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to resubmit payment.')
    } finally {
      setResubmitting(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Course Registration & Payments"
        subtitle="Browse published courses, register via bank transfer, and track payment verification."
      />

      {error ? <Alert kind="error">{error}</Alert> : null}
      {message ? <Alert kind="success">{message}</Alert> : null}

      <div className="grid-2">
        <Card
          title="Course catalog"
          actions={
            <input
              type="search"
              placeholder="Search code, title, subject…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ padding: '0.4rem 0.65rem', borderRadius: 'var(--radius)', border: '1px solid var(--border)' }}
            />
          }
        >
          <Loader state={catalogState}>
            {(courses) =>
              courses.length === 0 ? (
                <EmptyState title="No published courses found" />
              ) : (
                <ul className="list">
                  {courses.map((c) => {
                    const isActive = c.enrollmentStatus === 'ACTIVE'
                    const isPending = c.enrollmentStatus === 'PENDING_PAYMENT'
                    const selected = inCart(c.id)
                    return (
                      <li key={c.id} style={{ alignItems: 'flex-start' }}>
                        <div>
                          <strong>{c.courseCode} — {c.title}</strong>
                          <p className="muted">
                            {c.subjectName} · {c.lecturerName}
                            {c.semester ? ` · ${c.semester}` : ''}
                            {c.academicYear ? ` (${c.academicYear})` : ''}
                          </p>
                          {c.description ? <small className="muted" style={{ display: 'block' }}>{c.description}</small> : null}
                          <strong style={{ display: 'inline-block', marginTop: '0.25rem' }}>{formatLkr(c.priceLkr)}</strong>
                        </div>
                        <div className="page-actions">
                          {isActive ? (
                            <Badge value="ACTIVE" label="Enrolled" />
                          ) : isPending ? (
                            <Badge value="PENDING_PAYMENT" label="Pending payment" />
                          ) : (
                            <Button
                              variant={selected ? 'secondary' : 'primary'}
                              onClick={() => toggleCart(c)}
                            >
                              {selected ? 'Remove' : 'Add to cart'}
                            </Button>
                          )}
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )
            }
          </Loader>
        </Card>

        <div className="stack">
          <Card title="Payment instructions">
            <Loader state={instructionsState}>
              {(ins) => (
                <div className="stack">
                  <dl className="details">
                    <dt>Bank</dt><dd>{ins.bankName}</dd>
                    <dt>Account name</dt><dd>{ins.accountName}</dd>
                    <dt>Account number</dt><dd><strong>{ins.accountNumber}</strong></dd>
                    <dt>Branch</dt><dd>{ins.branch}</dd>
                  </dl>
                  <p className="muted">{ins.referenceFormat} {ins.notes}</p>
                </div>
              )}
            </Loader>
          </Card>

          <Card title={`Registration cart (${cart.length})`}>
            {cart.length === 0 ? (
              <EmptyState title="Your cart is empty">Select courses from the catalog to register.</EmptyState>
            ) : (
              <form className="form" onSubmit={handleCheckout}>
                <ul className="list">
                  {cart.map((c) => (
                    <li key={c.id}>
                      <span><strong>{c.courseCode}</strong> — {c.title}</span>
                      <div className="page-actions">
                        <span>{formatLkr(c.priceLkr)}</span>
                        <Button type="button" variant="ghost" onClick={() => toggleCart(c)}>Remove</Button>
                      </div>
                    </li>
                  ))}
                </ul>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '1.05rem' }}>
                  <span>Total payable</span>
                  <span>{formatLkr(cartTotal)}</span>
                </div>
                <TextField
                  label="Bank transfer reference (optional)"
                  value={paymentRef}
                  onChange={(e) => setPaymentRef(e.target.value)}
                  placeholder="e.g. TXN-99412 or Branch receipt no."
                />
                <div className="field">
                  <label htmlFor="slip-upload">Payment slip (JPG, PNG, WEBP, or PDF, max 5 MB) <span className="required">*</span></label>
                  <input
                    id="slip-upload"
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
                    onChange={(e) => setSlipFile(e.target.files?.[0] ?? null)}
                    required
                  />
                </div>
                <div className="form-actions">
                  <Button type="submit" loading={submitting}>Submit registration &amp; slip</Button>
                </div>
              </form>
            )}
          </Card>
        </div>
      </div>

      <Card title="My registered courses">
        <Loader state={enrollmentsState}>
          {(items) =>
            items.length === 0 ? (
              <EmptyState title="No course registrations yet" />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Course</th>
                      <th>Subject</th>
                      <th>Lecturer</th>
                      <th>Fee</th>
                      <th>Registration status</th>
                      <th>Registered at</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((e) => (
                      <tr key={e.id}>
                        <td>
                          <strong>{e.courseCode}</strong> — {e.title}
                          {e.status === 'ACTIVE' ? <> · <Link to="/courses">Open</Link></> : null}
                        </td>
                        <td>{e.subjectName}</td>
                        <td>{e.lecturerName}</td>
                        <td>{formatLkr(e.priceLkr)}</td>
                        <td><Badge value={e.status} /></td>
                        <td className="muted">{formatDateTime(e.enrolledAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          }
        </Loader>
      </Card>

      <Card title="Payment status & history">
        <Loader state={paymentsState}>
          {(list) =>
            list.length === 0 ? (
              <EmptyState title="No payment submissions yet" />
            ) : (
              <div className="stack">
                {list.map((p) => (
                  <div key={p.id} style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
                      <div>
                        <strong>Payment #{p.id}</strong> · {formatLkr(p.totalAmountLkr)}
                        {p.resubmittedFromId ? <span className="muted"> (Resubmission of #{p.resubmittedFromId})</span> : null}
                        <div className="muted" style={{ fontSize: '0.88rem' }}>
                          Submitted {formatDateTime(p.createdAt)} · Slip: <a href={paymentsApi.slipUrl(p.id)} target="_blank" rel="noreferrer">{p.slipFileName}</a>
                          {p.paymentReference ? ` · Ref: ${p.paymentReference}` : ''}
                        </div>
                      </div>
                      <Badge value={p.status} />
                    </div>

                    <p className="muted" style={{ marginTop: '0.5rem' }}>
                      Courses: {p.courses.map((c) => `${c.courseCode} (${c.title})`).join(', ')}
                    </p>

                    {p.verificationNotes ? (
                      <p style={{ marginTop: '0.35rem' }}><strong>Verification notes:</strong> {p.verificationNotes}</p>
                    ) : null}

                    {p.status === 'REJECTED' && p.rejectionReason ? (
                      <Alert kind="error">
                        <strong>Rejection reason:</strong> {p.rejectionReason}
                      </Alert>
                    ) : null}

                    {p.status === 'REJECTED' ? (
                      resubmitId === p.id ? (
                        <form className="form" style={{ marginTop: '0.75rem' }} onSubmit={(e) => handleResubmit(e, p)}>
                          <TextField
                            label="New transfer reference (optional)"
                            value={resubmitRef}
                            onChange={(e) => setResubmitRef(e.target.value)}
                          />
                          <div className="field">
                            <label htmlFor={`resubmit-${p.id}`}>New payment slip <span className="required">*</span></label>
                            <input
                              id={`resubmit-${p.id}`}
                              type="file"
                              accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
                              onChange={(e) => setResubmitFile(e.target.files?.[0] ?? null)}
                              required
                            />
                          </div>
                          <div className="form-actions">
                            <Button type="button" variant="secondary" onClick={() => setResubmitId(null)}>Cancel</Button>
                            <Button type="submit" loading={resubmitting}>Resubmit payment</Button>
                          </div>
                        </form>
                      ) : (
                        <div style={{ marginTop: '0.75rem' }}>
                          <Button variant="secondary" onClick={() => { setResubmitId(p.id); setResubmitRef(p.paymentReference ?? ''); setResubmitFile(null) }}>
                            Resubmit payment slip
                          </Button>
                        </div>
                      )
                    ) : null}
                  </div>
                ))}
              </div>
            )
          }
        </Loader>
      </Card>
    </>
  )
}
