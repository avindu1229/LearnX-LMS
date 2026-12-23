import { useApi } from '../../../lib/useApi'
import { dashboardApi } from '../api/dashboardApi'
import { HeroRing, PanelSkeleton } from './HeroRing'

/** On the right for lecturers: what needs marking. */
export function LecturerPanel() {
  const { data } = useApi(dashboardApi.lecturer, [])
  if (!data) return <PanelSkeleton />
  const { hero, kpis } = data
  return (
    <div className="hero-panel-row">
      <HeroRing value={hero.markedPercent}>
        <small>Marked</small>
        <strong>{hero.markedPercent}%</strong>
      </HeroRing>
      <div className="hero-panel-stats">
        <div>
          <span className="hp-dot hp-dot-cyan" />
          <span>
            <strong>{hero.examsToday}</strong> exam(s) today
          </span>
        </div>
        <div>
          <span className="hp-dot hp-dot-amber" />
          <span>
            <strong>{kpis.answersToMark}</strong> answers to mark
          </span>
        </div>
        <div>
          <span className="hp-dot hp-dot-violet" />
          <span>
            <strong>{hero.draftQuestions}</strong> draft questions to review
          </span>
        </div>
      </div>
    </div>
  )
}
