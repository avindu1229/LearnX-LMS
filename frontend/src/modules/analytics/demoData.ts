import type { ClassTopic, CourseInsight, HistoryPoint, Readiness, Recommendation, TopicHistory, TopicStat } from './api'

/** Fake data for the demo student and the demo lecturer. Delete this file when the backend is connected. */

const status = (p: number): TopicStat['status'] => (p < 50 ? 'WEAK' : p < 75 ? 'GOOD' : 'STRONG')
const topic = (topicId: number, courseCode: string, topicName: string, answered: number, correct: number, language: TopicStat['language'] = 'EN'): TopicStat => {
  const percent = Math.round((correct / answered) * 100)
  return { topicId, courseCode, topicName, language, answered, correct, percent, status: status(percent) }
}

const topics: TopicStat[] = [
  topic(1, 'SCI-101', 'Photosynthesis', 22, 18),
  topic(2, 'SCI-101', 'Electricity', 24, 9),
  topic(3, 'SCI-101', 'Matter', 18, 11),
  topic(4, 'MAT-101', 'Algebra', 20, 15, 'SI'),
  topic(5, 'MAT-101', 'Geometry', 16, 7, 'SI'),
]

const series = (values: number[]): HistoryPoint[] =>
  ['2026-11-03', '2026-11-10', '2026-11-17', '2026-11-24', '2026-12-01'].map((date, i) => ({ date, percent: values[i] }))

const history: TopicHistory[] = [
  { topicId: 1, topicName: 'Photosynthesis', points: series([60, 68, 74, 79, 82]) },
  { topicId: 2, topicName: 'Electricity', points: series([48, 44, 41, 40, 38]) },
  { topicId: 3, topicName: 'Matter', points: series([40, 47, 52, 58, 61]) },
  { topicId: 4, topicName: 'Algebra', points: series([62, 64, 68, 69, 75]) },
  { topicId: 5, topicName: 'Geometry', points: series([50, 47, 46, 44, 44]) },
]

const recommendations: Recommendation[] = [
  { id: 1, topicId: 2, topicName: 'Electricity', courseCode: 'SCI-101', priority: 'HIGH',
    message: 'Review Electricity', reason: 'You answered 9 of 24 questions correctly (38%), and your score has dropped four weeks in a row.' },
  { id: 2, topicId: 5, topicName: 'Geometry', courseCode: 'MAT-101', priority: 'HIGH',
    message: 'Review Geometry', reason: 'You answered 7 of 16 questions correctly (44%).' },
  { id: 3, topicId: 3, topicName: 'Matter', courseCode: 'SCI-101', priority: 'MEDIUM',
    message: 'Practise Matter questions', reason: 'Improving (61%), but a few more practice questions would move it to Strong.' },
]

const readiness: Readiness = {
  score: 62,
  label: 'Getting there',
  nextAssessment: 'SCI-101 Term 1 Test',
  assessmentDate: '2026-12-18',
}

const classTopic = (topicId: number, topicName: string, classAverage: number, studentsStruggling: number): ClassTopic => ({
  topicId, topicName, classAverage, status: status(classAverage), studentsStruggling, studentsTotal: 24,
})

const insights: CourseInsight[] = [
  { courseId: 1, courseCode: 'SCI-101', title: 'Grade 10 Science', topics: [
    classTopic(2, 'Electricity', 41, 15),
    classTopic(3, 'Matter', 58, 9),
    classTopic(1, 'Photosynthesis', 77, 3),
  ] },
  { courseId: 2, courseCode: 'MAT-101', title: 'Grade 10 Mathematics', topics: [
    classTopic(5, 'Geometry', 46, 13),
    classTopic(4, 'Algebra', 71, 5),
  ] },
]

export const demo = { topics, history, recommendations, readiness, insights }
