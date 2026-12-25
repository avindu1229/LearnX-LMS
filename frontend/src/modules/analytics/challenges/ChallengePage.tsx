import { ArrowLeft, Swords, Users } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { Loader } from '../../../components/Loader'
import { plural } from '../../../lib/format'
import { useApi } from '../../../lib/useApi'
import type { PracticeQuestion } from '../../courses/api/practiceApi'
import { type Challenge, questionBankApi } from '../api/questionBankApi'
import { PaperResult } from '../questionBank/PaperResult'
import { usePaperAnswers } from '../questionBank/usePaperAnswers'
import { HeroChip, HeroChips, PageHero } from '../shared/PageHero'
import { DownloadPaper } from './DownloadPaper'
import { PaperSheet } from './PaperSheet'

/** Student: the paper of one challenge. Answer it here, or download it. */
export function ChallengePage() {
  const id = Number(useParams().id)
  const state = useApi(() => questionBankApi.challenge(id), [id])
  return (
    <Loader state={state}>
      {(data) => (
        <ChallengePaper key={data.challenge.id} challenge={data.challenge} questions={data.questions} />
      )}
    </Loader>
  )
}

/** What ChallengePaper needs. */
type ChallengePaperProps = { challenge: Challenge; questions: PracticeQuestion[] }

/** The banner, then the paper or its result. */
function ChallengePaper({ challenge, questions }: ChallengePaperProps) {
  const paper = usePaperAnswers(questions, (answers) => questionBankApi.checkChallenge(challenge.id, answers))
  const title = `${challenge.topicName} paper`
  return (
    <>
      <PageHero
        icon={Swords}
        page="Challenge"
        title={title}
        subtitle={`${challenge.fromName} sent this to your class.`}
      >
        <HeroChips>
          <HeroChip icon={Users}>Done by {plural(challenge.doneBy, 'student')}</HeroChip>
          {challenge.myScore != null ? (
            <HeroChip icon={Swords}>
              My best: {challenge.myScore} of {challenge.myTotal}
            </HeroChip>
          ) : null}
        </HeroChips>
        <div className="hero-actions">
          <DownloadPaper title={title} course={challenge.courseTitle} questions={questions} />
        </div>
      </PageHero>
      {paper.result ? (
        <PaperResult questions={questions} paper={paper} result={paper.result}>
          <Link className="btn btn-primary" to="/student/study-plan">
            <ArrowLeft size={16} /> Back to my study plan
          </Link>
        </PaperResult>
      ) : (
        <PaperSheet title={title} questions={questions} paper={paper} />
      )}
    </>
  )
}
