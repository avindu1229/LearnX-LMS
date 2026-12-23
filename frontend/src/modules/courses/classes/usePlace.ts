import { useSearchParams } from 'react-router'

/** The class in the address: its number, or 'open' for the lessons that every student can open. */
export type ClassId = number | 'open'

/**
 * Remembers the chosen class, month and open lesson in the address, like ?class=3&month=2026-12.
 * So the back button works, and a page can be shared as a link.
 */
export function usePlace() {
  const [params, setParams] = useSearchParams()
  const inAddress = params.get('class')

  /** Changes some values in the address and keeps the others. null removes a value. */
  const change = (values: Record<string, string | null>) => {
    const next = new URLSearchParams(params)
    for (const [name, value] of Object.entries(values)) {
      if (value === null) next.delete(name)
      else next.set(name, value)
    }
    setParams(next, { preventScrollReset: true })
  }
  return {
    classId: inAddress === 'open' ? ('open' as const) : Number(inAddress) || null,
    month: params.get('month'),
    materialId: Number(params.get('material')) || null,
    chooseClass: (id: ClassId) => change({ class: String(id), month: null }),
    /** The month 'none' means: every month card is closed. */
    chooseMonth: (classId: number, period: string) => change({ class: String(classId), month: period }),
    openMaterial: (id: number | null) => change({ material: id === null ? null : String(id) }),
  }
}
