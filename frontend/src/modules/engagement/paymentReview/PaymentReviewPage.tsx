import { Link, useNavigate, useParams } from 'react-router'
import { useCurrentUser } from '../../../app/AuthContext'
import { Card } from '../../../components/Card'
import { PageHeader } from '../../../components/PageHeader'
import { PaymentReview } from './PaymentReview'

/** One payment on its own page. The link in the notification opens it, for an admin or a lecturer. */
export function PaymentReviewPage() {
  const id = Number(useParams().paymentId)
  const list = `/${useCurrentUser().role}/payments`
  const navigate = useNavigate()
  return (
    <>
      <PageHeader title="Review payment" actions={<Link to={list}>All payments</Link>} />
      <Card>
        <PaymentReview id={id} onDone={() => navigate(list)} />
      </Card>
    </>
  )
}
