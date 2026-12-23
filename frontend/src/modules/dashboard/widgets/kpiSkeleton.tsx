import { Skeleton } from '../../../components/Loader'

/** Grey boxes while the numbers load. */
export const kpiSkeleton = (
  <div className="stats">
    {[0, 1, 2, 3].map((i) => (
      <Skeleton key={i} height={118} />
    ))}
  </div>
)
