import { CalendarClock, Gauge } from 'lucide-react'
import { formatDateTime } from '../../../lib/format'
import type { Readiness, UpcomingExam } from '../api/studyPlanApi'
import { daysAway } from '../shared/dates'
import { HeroChip, HeroChips, PageHero } from '../shared/PageHero'
import { ScoreRing } from '../shared/ScoreRing'

/** What ReadinessHero needs. */
type ReadinessHeroProps = {
  readiness: Readiness
  exams: UpcomingExam[]
  choose: (examId: number) => void
}

/** The main message for each level. */
const message = {
  NOT_READY: 'Not ready yet, but there is time',
  ALMOST_READY: 'You are almost ready',
  READY: 'You are ready',
}

/** The banner of exam readiness: the score, the exam and the days that are left. */
export function ReadinessHero({ readiness, exams, choose }: ReadinessHeroProps) {
  return (
    <PageHero
      icon={Gauge}
      page="Exam readiness"
      title={message[readiness.level]}
      subtitle={`${readiness.examTitle} is ${daysAway(readiness.startsAt)}.`}
      side={<ScoreRing value={Number(readiness.readiness)} label="ready" size={148} />}
    >
      <HeroChips>
        <HeroChip icon={CalendarClock}>{formatDateTime(readiness.startsAt)}</HeroChip>
      </HeroChips>
      {exams.length > 1 ? (
        <div className="m4-chips" role="group" aria-label="Choose an exam">
          {exams.map((exam) => (
            <button
              key={exam.id}
              type="button"
              className={`m4-chip ${exam.id === readiness.examId ? 'on' : ''}`}
              aria-pressed={exam.id === readiness.examId}
              onClick={() => choose(exam.id)}
            >
              {exam.title}
            </button>
          ))}
        </div>
      ) : null}
    </PageHero>
  )
}
