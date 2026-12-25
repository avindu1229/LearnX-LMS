# Module 4: progress and study advice

Every file in one line. The text comes from the comment at the top of each file.

## Backend: `backend/LearnX.Api/Modules/Analytics/`

### Top folder

| File | What it does |
|---|---|
| `AnalyticsModule.cs` | Module 4: progress, recommendations, study plans and class insights. This list tells ASP.NET which classes it may create for the controllers. |

### Assistant

| File | What it does |
|---|---|
| `AssistantController.cs` | The AI study coach. It only gets numbers, topic names and dates, never a name or an id. |
| `StudentFacts.cs` | Writes the student's numbers as short sentences for the AI. |

### Lecturer

| File | What it does |
|---|---|
| `ClassAnalyticsController.cs` | Class overview: average, pass rate, trend and best and weakest topics. |
| `ClassScores.cs` | The score of every student in every topic of a course (from released exams). |
| `ClassStudentsController.cs` | Students of a course with their average, weakest first. |
| `ClassTopicReader.cs` | Adds up the topic scores of the whole class. |
| `ClassTopicsController.cs` | Topic scores of the class, and the class average over time. |
| `HeatmapController.cs` | The heatmap: students in rows, topics in columns, colour shows the level. |
| `LecturerOverviewController.cs` | One line for each of the lecturer's courses. |
| `QuestionQualityController.cs` | Which exam questions were too hard or too easy. |
| `StudentInsightController.cs` | One student's learning profile, only for a lecturer who teaches that student. |

### Readiness

| File | What it does |
|---|---|
| `ReadinessController.cs` | How ready is the student for one coming exam? A clear formula, not a grade prediction. |
| `ReadinessRules.cs` | The exam readiness score: topics + recent exams + practice, minus points for weak topics. |

### Recommendations

| File | What it does |
|---|---|
| `AnalyticsOnResults.cs` | When M3 releases results, refresh the recommendations of those students (Module 4 listens to the event). |
| `NextActionController.cs` | "What should I study now?": the one most useful next step. |
| `RecommendationReader.cs` | Reads the recommendations of a student, the most important first. |
| `RecommendationRules.cs` | Decides what to recommend for a topic and how important it is. |
| `RecommendationSync.cs` | Keeps the student's recommendations up to date with their newest results. |
| `RecommendationsController.cs` | What to study next: the list, and "done" or "not now". |

### Settings

| File | What it does |
|---|---|
| `AnalyticsSettingsController.cs` | Admin: change the limits for WEAK, GOOD and so on, and calculate everything again. |
| `AnalyticsSettingsInputs.cs` | The shape of the data: `ReadinessWeights`, `SettingsInput`. |

### Shared

| File | What it does |
|---|---|
| `AnalyticsModels.cs` | The shape of the data: `AnalyticsSettings`, `Outcome`, `TopicPerformance`, `PlanTopic`, `PlanItem`. |
| `AnalyticsRules.cs` | Turns marks into percentages, levels (WEAK to STRONG) and trends. No database. |
| `AnalyticsService.cs` | Reads the numbers that all analytics pages use: settings, answers, results and practice. |
| `StudentContext.cs` | More about one student: coming exams, study language and helpful materials. |

### Student

| File | What it does |
|---|---|
| `AnalyticsNote.cs` | The small note under the topic scores. |
| `PerformanceController.cs` | The student's own progress: overall average and all topics. |
| `StudentAnalyticsInputs.cs` | The shape of the data: `RecStatusInput`, `StudyPlanInput`, `PlanItemInput`, `AssistantInput`. |
| `TopicDetailController.cs` | Everything about one topic of the student: score, mistakes and materials. |

### StudyPlan

| File | What it does |
|---|---|
| `StudyPlanController.cs` | The study plan: see it, make a new one and tick tasks. |
| `StudyPlanItemController.cs` | Tick one task of the study plan. |
| `StudyPlanReader.cs` | Reads a study plan with its tasks. |
| `StudyPlanRules.cs` | Decides what a student studies on each day of a study plan. Only rules: no database and no AI. |
| `StudyPlanSaver.cs` | Saves a new study plan with its tasks. |
| `StudyPlanTasks.cs` | Writes the tasks for one day of a study plan: a mock exam, a light day or a normal day. |
| `StudyPlanTopics.cs` | Finds which topics the plan needs, and writes its short summary. |

## Frontend: `frontend/src/modules/analytics/`

### Top folder

| File | What it does |
|---|---|
| `analytics-cards.css` | Module 4: study now, recommendations, readiness and charts. |
| `analytics-topics.css` | Module 4: the topic rows and their bars. |
| `index.tsx` | The pages, sidebar links and dashboard cards of this module. |

### api

| File | What it does |
|---|---|
| `classApi.ts` | Calls for the lecturer's class analytics. |
| `progressApi.ts` | Calls for the student's marks, topics and recommendations. |
| `studyPlanApi.ts` | Calls for the study plan, exam readiness and the study assistant. |

### lecturer

| File | What it does |
|---|---|
| `ClassInsightsWidget.tsx` | Lecturer dashboard card: each course's class average and its weakest topic. |
| `ClassNumbers.tsx` | The main numbers of the class, with charts. |
| `ClassTopicsCard.tsx` | How well the class knows each topic. |
| `HeatmapPage.tsx` | Lecturer: student × topic grid. Red cells show where to re-teach. |
| `InsightCard.tsx` | Everything about one student. |
| `LecturerInsightsPage.tsx` | For the lecturer: how the class is doing. |
| `QuestionQualityCard.tsx` | Questions that are too easy or too hard. |
| `StudentButton.tsx` | One student in the list. Click to see more. |
| `StudentInsightsPage.tsx` | Lecturer: students of a course (weakest first) and one student's learning profile. |
| `StudentListCard.tsx` | The students of the class, with search. |

### shared

| File | What it does |
|---|---|
| `ReadinessRing.tsx` | A ring that shows how ready the student is. |
| `RecommendationItem.tsx` | One recommendation with links to study material. |
| `TopicBadges.tsx` | The colour of each topic status. */ const statusTone: Record<TopicStatus, string> = { WEAK: 'red', NEEDS_IMPROVEMENT: 'amber', GOOD: 'blue', STRONG: 'green', } |
| `TopicList.tsx` | A list of topics. |
| `progressLabels.ts` | The topic statuses in words. |

### student

| File | What it does |
|---|---|
| `PerformanceCharts.tsx` | My average, my trend and my marks per exam. |
| `StudentProgressPage.tsx` | Student: results over time, topic strengths (weakest first) and what to do next. |
| `StudyNowWidget.tsx` | Student dashboard card: the single most useful next step. |
| `TopicDetailView.tsx` | One topic: my trend and what to study. |
| `WhatToStudyCard.tsx` | Topics that I should study next. |

### studyPlan

| File | What it does |
|---|---|
| `AssistantPage.tsx` | Student: ask the AI about your own progress. The AI only gets numbers, topic names and dates. |
| `NewPlan.tsx` | Choose a course, the number of days and the minutes for each day. |
| `PlanDay.tsx` | All tasks of one day. |
| `PlanView.tsx` | My study plan, day by day. |
| `ReadinessPage.tsx` | Student: how prepared they are for an upcoming exam (transparent formula, not a grade). |
| `StudyPlanPage.tsx` | Student: the next action and a day-by-day study plan built from weak topics and the next exam. |
