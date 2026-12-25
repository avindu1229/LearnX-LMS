import { useParams, useSearchParams } from 'react-router'

/** Reads the address of a study page: /…/:topicId?course=1&task=5. The task is the plan task to tick at the end. */
export function useTopicPage() {
  const { topicId } = useParams()
  const [params] = useSearchParams()
  return {
    topicId: Number(topicId),
    courseId: Number(params.get('course')) || 0,
    taskId: Number(params.get('task')) || 0,
    search: params.toString(),
  }
}
