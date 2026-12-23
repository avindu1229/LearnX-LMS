import { Link, useParams } from 'react-router'
import { Badge } from '../../../components/Badge'
import { Card } from '../../../components/Card'
import { ProgressRing } from '../../../components/charts/ProgressRing'
import { Loader } from '../../../components/Loader'
import { PageHeader } from '../../../components/PageHeader'
import { formatDateTime } from '../../../lib/format'
import { useApi } from '../../../lib/useApi'
import { type ResultDetail, resultsApi } from '../api/resultsApi'
import { ResultQuestion } from './ResultQuestion'

/** Page with one released result: the marks and every question. */
export function ResultDetailPage() {
  const id = Number(useParams().resultId)
  const state = useApi(() => resultsApi.myResult(id), [id])
  return (
    <Loader state={state}>
      {(r) => (
        <>
          <PageHeader
            title={r.examTitle}
            subtitle={`${r.courseTitle} · released ${formatDateTime(r.releasedAt)}`}
            actions={
              <Link className="btn btn-secondary" to="/student/results">
                All results
              </Link>
            }
          />
          <div className="stack">
            <Card>
              <ResultScore result={r} />
            </Card>
            {r.questions.map((q) => (
              <ResultQuestion key={q.questionId} q={q} />
            ))}
          </div>
        </>
      )}
    </Loader>
  )
}

/** My score and the lecturer's comment. */
function ResultScore({ result }: { result: ResultDetail }) {
  return (
    <div className="row" style={{ gap: '2rem' }}>
      <ProgressRing value={Number(result.percentage)} label="score" />
      <div className="stack-sm">
        <span className="big-number">
          {result.score} / {result.totalMarks}
        </span>
        {result.passed != null ? (
          <span>
            {result.passed ? (
              <Badge value="APPROVED" label="Passed" />
            ) : (
              <Badge value="REJECTED" label="Not passed yet" />
            )}
          </span>
        ) : null}
        <span className="small muted">
          {result.objectiveCorrect} objective answers correct, {result.objectiveIncorrect} incorrect
        </span>
        {result.feedback ? (
          <span>
            <strong>Lecturer:</strong> {result.feedback}
          </span>
        ) : null}
      </div>
    </div>
  )
}
