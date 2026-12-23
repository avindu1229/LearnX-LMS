import { api, query } from '../../../lib/api'
import type { Paged, PersonRef } from '../../courses/api/sharedTypes'
import type { Registration } from './marketplaceApi'

/** One payment with its bank slips. */
export interface Payment {
  id: number
  reference: string
  amount: number
  currency: 'LKR'
  status: 'AWAITING_SLIP' | 'PENDING' | 'APPROVED' | 'REJECTED'
  paymentMethod?: string | null
  paymentDate?: string | null
  submittedAt?: string | null
  verifiedAt?: string | null
  verifiedBy?: PersonRef | null
  rejectionReason?: string | null
  createdAt: string
  registrations: Registration[]
  slips: { id: number; fileName: string; uploadedAt: string }[]
  student?: { id: number; fullName: string; studentNumber?: string | null } | null
}

/** The bank account that students pay into. */
export interface Bank {
  bankName: string
  accountName: string
  accountNumber: string
  branch: string
}

/** The admin's payment page: the numbers at the top and one page of payments. */
export interface PaymentOverview {
  counts: { pending: number; approvedToday: number; rejected: number; awaitingSlip: number }
  page: Paged<Payment>
}

/** Calls for payments and bank slips. */
export const paymentsApi = {
  bank: () => api.get<Bank>('/payments/bank-details'),
  myPayments: () => api.get<Payment[]>('/me/payments'),
  uploadSlip: (paymentId: number, form: FormData) => api.upload<Payment>(`/payments/${paymentId}/slip`, form),
  slipUrl: (paymentId: number, slipId: number) => `/api/payments/${paymentId}/slips/${slipId}/download`,
  adminPayments: (f: { status?: string; search?: string; page?: number }) =>
    api.get<PaymentOverview>(`/admin/payments${query(f)}`),
  adminPayment: (id: number) =>
    api.get<{
      payment: Payment
      history: { action: string; by: string; at: string; reason?: string | null }[]
    }>(`/admin/payments/${id}`),
  approve: (id: number) => api.post<Payment>(`/admin/payments/${id}/approve`),
  reject: (id: number, reason: string) => api.post<Payment>(`/admin/payments/${id}/reject`, { reason }),
}
