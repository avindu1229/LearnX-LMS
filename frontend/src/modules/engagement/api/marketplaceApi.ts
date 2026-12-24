import { api, query } from '../../../lib/api'
import type { Paged, PersonRef } from '../../courses/api/sharedTypes'
import type { Bank, Payment } from './paymentsApi'

/** One course in the marketplace. */
export interface CatalogCourse {
  id: number
  courseCode: string
  title: string
  description?: string | null
  subject?: { id: number; name: string } | null
  lecturer: PersonRef
  grade?: number | null
  topicCount: number
  lessonCount: number
  /** The names of the classes: Theory, Revision, Paper. */
  classes: string[]
  periods: MonthOnSale[]
  myStatus: 'NONE' | 'IN_CART' | 'PENDING' | 'ACTIVE'
}

/** One month of a course that a student can buy. `state` says if this student has it already. */
export interface MonthOnSale {
  pricingId: number
  period: string
  label: string
  price: number
  currency: 'LKR'
  topics: string[]
  state: 'NONE' | 'IN_CART' | 'PENDING' | 'OPEN'
}

/** One course in the cart. */
export interface CartItem {
  id: number
  pricingId: number
  courseId: number
  courseCode: string
  courseTitle: string
  period: string
  periodLabel: string
  price: number
  priceChanged: boolean
}

/** The courses in my cart, with the total. */
export interface Cart {
  items: CartItem[]
  total: number
  currency: 'LKR'
}

/** One course that I registered for. */
export interface Registration {
  id: number
  courseId: number
  courseTitle: string
  period: string
  price: number
  status: string
  paymentId: number
  reference: string
  createdAt: string
}

/** The price of a course for one month. */
export interface PricingRow {
  id: number
  period: string
  label: string
  price: number
  isActive: boolean
  registrations: number
}

/** Calls for the marketplace, the cart and course prices. */
export const marketplaceApi = {
  catalog: (f: { search?: string; subject?: string; page?: number } = {}) =>
    api.get<Paged<CatalogCourse>>(`/catalog/courses${query(f)}`),
  subjects: () => api.get<{ name: string; courses: number }[]>('/catalog/subjects'),
  enrolNow: (pricingId: number) => api.post<Payment>('/registrations/enrol', { pricingId }),
  catalogCourse: (id: number) =>
    api.get<{ course: CatalogCourse; topics: { name: string }[] }>(`/catalog/courses/${id}`),
  pricing: (courseId: number) => api.get<PricingRow[]>(`/courses/${courseId}/pricing`),
  addPricing: (courseId: number, period: string, price: number) =>
    api.post<PricingRow[]>(`/courses/${courseId}/pricing`, { period, price }),
  updatePricing: (id: number, price: number, isActive: boolean) =>
    api.put<PricingRow[]>(`/pricing/${id}`, { price, isActive }),
  cart: () => api.get<Cart>('/cart'),
  addToCart: (pricingId: number) => api.post<Cart>('/cart/items', { pricingId }),
  removeFromCart: (id: number) => api.delete<Cart>(`/cart/items/${id}`),
  checkout: () => api.post<{ payment: Payment; bank: Bank; instructions: string }>('/registrations/checkout'),
  registrations: () => api.get<Registration[]>('/me/registrations'),
  cancelRegistration: (id: number) => api.post<Registration>(`/registrations/${id}/cancel`),
}
