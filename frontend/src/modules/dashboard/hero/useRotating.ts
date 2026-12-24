import { useEffect, useState } from 'react'

/** Cycles through a few short lines, one every few seconds. */
export function useRotating(lines: string[], ms = 6000) {
  const [i, setI] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % lines.length), ms)
    return () => clearInterval(t)
  }, [lines.length, ms])
  return lines[i]
}
