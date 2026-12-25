import { Navigate, useLocation } from 'react-router'

/**
 * "Ask my course" is now part of the AI tutor. Old links (for example from Module 4)
 * still go to /ask-my-course, so we send them to /ai-tutor with the same course and topic.
 */
export function AskMyCourseRedirect() {
  const { search } = useLocation()
  return <Navigate to={`/ai-tutor${search}`} replace />
}
