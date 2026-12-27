import { api, query } from '../../../lib/api'
import type { Paged } from '../../courses/api/sharedTypes'
import type { Payment, PaymentOverview, PaymentStep } from './paymentsApi'

/** Who checks the payment. Each role has its own address on the server. */
export type Reviewer = 'admin' | 'lecturer'

/** Calls to check payments, for admins and (when it is switched on) lecturers. */
export const reviewApi = {
  adminPayments: (f: { status?: string; search?: string; page?: number }) =>
    api.get<PaymentOverview>(`/admin/payments${query(f)}`),
  lecturerEnabled: () => api.get<{ enabled: boolean }>('/lecturer/payments/enabled'),
  lecturerPayments: (f: { status?: string; page?: number }) =>
    api.get<{ counts: { pending: number }; page: Paged<Payment> }>(`/lecturer/payments${query(f)}`),
  payment: (who: Reviewer, id: number) =>
    api.get<{ payment: Payment; history: PaymentStep[] }>(`/${who}/payments/${id}`),
  approve: (who: Reviewer, id: number) => api.post<Payment>(`/${who}/payments/${id}/approve`),
  reject: (who: Reviewer, id: number, reason: string) =>
    api.post<Payment>(`/${who}/payments/${id}/reject`, { reason }),
}
