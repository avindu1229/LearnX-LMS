import { useSearchParams } from 'react-router'

/** The class in the address: its number, or 'open' for the lessons that every student can open. */
export type ClassId = number | 'open'

/** The address of the page of one month. */
export const monthLink = (courseId: number, classId: number, period: string) =>
  `/courses/${courseId}/classes/${classId}/months/${period}`

/**
 * Remembers the chosen class, the chosen topic and the open lesson in the address, like ?topic=3&material=8.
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
    materialId: Number(params.get('material')) || null,
    topicId: Number(params.get('topic')) || null,
    chooseClass: (id: ClassId) => change({ class: String(id), topic: null }),
    /** null shows the lessons of every topic. */
    chooseTopic: (id: number | null) => change({ topic: id === null ? null : String(id) }),
    openMaterial: (id: number | null) => change({ material: id === null ? null : String(id) }),
  }
}
