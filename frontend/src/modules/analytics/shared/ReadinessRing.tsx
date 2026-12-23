/** A ring that shows how ready the student is. */
export function ReadinessRing({ score }: { score: number }) {
  return (
    <div className="ring" style={{ ['--p' as string]: score }} role="img" aria-label={`Readiness ${score}%`}>
      <span>{Math.round(score)}%</span>
    </div>
  )
}
