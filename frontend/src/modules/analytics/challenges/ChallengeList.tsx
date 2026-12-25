import { ArrowRight, CheckCircle2, Swords } from 'lucide-react'
import { Link } from 'react-router'
import { Loader } from '../../../components/Loader'
import { plural } from '../../../lib/format'
import { useApi } from '../../../lib/useApi'
import { type Challenge, questionBankApi } from '../api/questionBankApi'
import '../styles/challenges.css'

/** The challenges that classmates sent. With a `topicId` only the ones about that topic. */
export function ChallengeList({ topicId }: { topicId?: number }) {
  const state = useApi(() => questionBankApi.challenges(topicId), [topicId ?? 0])
  return (
    <div className="challenges">
      <h3>
        <Swords size={17} /> Challenges from classmates
      </h3>
      <Loader state={state}>
        {(list) =>
          list.length === 0 ? (
            <p>No challenges now. Finish the question bank, then send one to your class.</p>
          ) : (
            list.map((challenge) => <ChallengeRow key={challenge.id} challenge={challenge} />)
          )
        }
      </Loader>
    </div>
  )
}

/** One challenge. Click to open its paper. A finished one is green. */
function ChallengeRow({ challenge }: { challenge: Challenge }) {
  const done = challenge.myScore != null
  return (
    <Link className={`challenge ${done ? 'done' : ''}`} to={`/student/challenges/${challenge.id}`}>
      <span className="challenge-text">
        <strong>{challenge.fromName} sent you a paper</strong>
        <small>
          {challenge.topicName}, {plural(challenge.questions, 'question')}. Done by{' '}
          {plural(challenge.doneBy, 'student')}
        </small>
      </span>
      {done ? (
        <span className="badge badge-green">
          <CheckCircle2 size={13} /> {challenge.myScore}/{challenge.myTotal}
        </span>
      ) : (
        <ArrowRight size={16} />
      )}
    </Link>
  )
}
