import { CalendarCheck, FileQuestion } from 'lucide-react'
import { Link } from 'react-router'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import { notify } from '../../../lib/notify'
import { errorMessage, useApi } from '../../../lib/useApi'
import { questionBankApi, type TopicPaper } from '../api/questionBankApi'
import { studyPlanApi } from '../api/studyPlanApi'
import { SendChallengeButton } from '../challenges/SendChallengeButton'
import { PageHero } from '../shared/PageHero'
import { PaperResult } from './PaperResult'
import { QuestionRunner } from './QuestionRunner'
import { usePaperAnswers } from './usePaperAnswers'
import { useTopicPage } from './useTopicPage'

/** Student: the question bank of one topic. */
export function QuestionBankPage() {
  const { topicId } = useTopicPage()
  const state = useApi(() => questionBankApi.paper(topicId), [topicId])
  return <Loader state={state}>{(topic) => <TopicQuestions key={topic.topicId} topic={topic} />}</Loader>
}

/** The questions one by one, then the result. */
function TopicQuestions({ topic }: { topic: TopicPaper }) {
  const { courseId, taskId } = useTopicPage()
  const paper = usePaperAnswers(topic.questions, (answers) => questionBankApi.checkPaper(topic.topicId, answers))

  /** Checks the answers. When all is answered, the task of the study plan is done too. */
  const finish = async () => {
    if (!(await paper.check()) || !taskId) return
    try {
      await studyPlanApi.setPlanItem(taskId, 'DONE')
      notify.success('Task done. It is green in your study plan now.')
    } catch (e) {
      notify.error(errorMessage(e))
    }
  }

  return (
    <>
      <PageHero
        icon={FileQuestion}
        page="Question bank"
        title={topic.topicName}
        subtitle="Answer every question. You see the right answers at the end."
      />
      {topic.questions.length === 0 ? (
        <Card>
          <EmptyState title="No questions for this topic yet" icon={FileQuestion}>
            Your lecturer has not added any.{' '}
            <Link to={`/practice?course=${courseId}&topic=${topic.topicId}`}>Practise with AI questions</Link>
          </EmptyState>
        </Card>
      ) : paper.result ? (
        <PaperResult questions={topic.questions} paper={paper} result={paper.result}>
          <Link className="btn btn-primary" to="/student/study-plan">
            <CalendarCheck size={16} /> Back to my study plan
          </Link>
          <SendChallengeButton topicId={topic.topicId} />
        </PaperResult>
      ) : (
        <QuestionRunner questions={topic.questions} paper={paper} onFinish={finish} />
      )}
    </>
  )
}
