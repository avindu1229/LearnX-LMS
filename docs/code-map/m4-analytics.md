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

### Challenges

| File | What it does |
|---|---|
| `ChallengeModels.cs` | The shape of the data: `ChallengeDto`, `ChallengeRow`. |
| `ChallengeStore.cs` | Reads and saves the challenges that students send to their class. |
| `ChallengesController.cs` | Challenges between students of one class: see them, answer one, and send one. |

### QuestionBank

| File | What it does |
|---|---|
| `QuestionBankController.cs` | A student answers the question bank of one topic. |
| `QuestionBankModels.cs` | The shape of the data: `BankQuestion`, `PaperQuestion`, `PaperMark`, `PaperResult`, `PaperAnswersInput`. |
| `QuestionBankReader.cs` | Reads the questions that a student may practise. Questions of coming exams are never shown. |
| `TopicPaperRules.cs` | Shows and marks a topic paper. No question can be skipped. |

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
| `MarksController.cs` | The student's own marks of every kind, for the charts of "My performance". |
| `PerformanceController.cs` | The student's own progress: overall average and all topics. |
| `StudentAnalyticsInputs.cs` | The shape of the data: `RecStatusInput`, `StudyPlanInput`, `PlanItemInput`, `AssistantInput`. |
| `StudentMarks.cs` | All marks of a student in one list: quizzes, papers, practice, question bank and challenges. |
| `TopicDetailController.cs` | Everything about one topic of the student: score, mistakes and materials. |
| `WaitingExams.cs` | Exams that the student finished, but the lecturer has not released the marks yet. |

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
| `analytics-cards.css` | Module 4: study now, recommendations and charts. |
| `analytics-topics.css` | Module 4: the topic rows and their bars. |
| `index.tsx` | The pages, sidebar links and dashboard cards of this module. |

### api

| File | What it does |
|---|---|
| `classApi.ts` | Calls for the lecturer's class analytics. |
| `marksApi.ts` | Call for the marks of the student. |
| `progressApi.ts` | Calls for the student's marks, topics and recommendations. |
| `questionBankApi.ts` | Calls for the question bank of a topic and the challenges between students. |
| `studyPlanApi.ts` | Calls for the study plan, exam readiness and the study assistant. |

### challenges

| File | What it does |
|---|---|
| `ChallengeList.tsx` | The challenges that classmates sent. |
| `ChallengePage.tsx` | Student: the paper of one challenge. Answer it here, or download it. |
| `DownloadPaper.tsx` | Opens the print window with only the paper in it, to save it as a PDF. |
| `PaperSheet.tsx` | The whole paper on one page. |
| `SendChallengeButton.tsx` | Sends a short paper about this topic to the class. |

### questionBank

| File | What it does |
|---|---|
| `PaperResult.tsx` | After the check: the score and every question with its right answer. |
| `QuestionBankPage.tsx` | Student: the question bank of one topic. |
| `QuestionRunner.tsx` | One question at a time. No question can be skipped. |
| `RecordingsPage.tsx` | Student: the recordings of one topic, then on to the questions. |
| `usePaperAnswers.ts` | Keeps the answers of a paper and lets the server mark them. |
| `useTopicPage.ts` | Reads the topic, the course and the plan task from the address. |

### lecturer

| File | What it does |
|---|---|
| `AttentionCard.tsx` | The students who need help first: they have a weak topic. The server sends the weakest first. |
| `ClassHero.tsx` | The banner of Class analytics: the class average and the topic to teach again. |
| `ClassInsightsWidget.tsx` | Lecturer dashboard card: each course's class average and its weakest topic. |
| `ClassNumbers.tsx` | The main numbers of the class as tiles, and the two charts. |
| `ClassTopicsCard.tsx` | How well the class knows each topic, the weakest first. |
| `HeatTable.tsx` | Students in rows and topics in columns. The first row is the whole class. |
| `HeatTools.tsx` | What the colours mean, and the buttons to sort the students. |
| `HeatmapPage.tsx` | Lecturer: student × topic grid. Red cells show where to re-teach. |
| `InsightCard.tsx` | Everything about one student: average, results, topics and suggestions. |
| `LecturerInsightsPage.tsx` | For the lecturer: how the class is doing. |
| `NoClasses.tsx` | Shown to a lecturer who has no course yet. |
| `QuestionQualityCard.tsx` | How many students got each question right, the hardest first. |
| `StudentButton.tsx` | One student in a list: picture, name, average and weak topics. Click to see more. |
| `StudentInsightsPage.tsx` | Lecturer: students of a course (weakest first) and one student's learning profile. |
| `StudentListCard.tsx` | The students of the class with search, the weakest first. |
| `heatNumbers.ts` | Averages and sorting for the heatmap. |
| `useClassPick.tsx` | The class of a lecturer page. It is kept in the address (?course=1), so a link opens the right class. Without it, the first class that has results is shown. |

### shared

| File | What it does |
|---|---|
| `NextStepCard.tsx` | The one topic to study now: the steps to do, and the challenges from classmates. |
| `PageHero.tsx` | The banner of an analytics page: the page name, the main message and one big number. |
| `RateBar.tsx` | A name, a number and a thin bar. |
| `RecommendationItem.tsx` | One recommendation with links to study material. |
| `ScoreRing.tsx` | A ring that fills up to the score. It is white on a dark banner and blue on a card. |
| `ScoreTrend.tsx` | Scores over time, always from 0 to 100. The newest score is written on the line. |
| `SmallNote.tsx` | A quiet line that explains what the numbers mean. |
| `TopicBadges.tsx` | The labels for a topic: level, priority and change. |
| `TopicList.tsx` | A list of topics. The course is only named when there is more than one. |
| `dates.ts` | Dates in short words: "22 Dec", "Mon", "in 6 days". |
| `progressLabels.ts` | The topic statuses in words. |

### student

| File | What it does |
|---|---|
| `ExamMarksCard.tsx` | The marks of "My exams": quizzes and papers. |
| `MarkNumbers.tsx` | Three small numbers above a chart: the average, the best and the newest mark. |
| `MarksChart.tsx` | One bar for each mark. The colour shows the kind of mark. |
| `MyMarksCards.tsx` | My marks, one card for each kind: exams, practice, question bank and challenges. |
| `PerformanceHero.tsx` | The banner of My performance: the average, the trend and the best and weakest topic. |
| `PracticeMarksCard.tsx` | One small card for one kind of self-study. |
| `StudentProgressPage.tsx` | Student: my average, my marks of each kind, my topics and what to do next. |
| `StudyNowWidget.tsx` | Student dashboard card: the single most useful next step. |
| `TopicCards.tsx` | All my topics as cards, the weakest first. |
| `TopicDetailView.tsx` | One topic: my score, my trend, my mistakes and what to study. |
| `TopicHelp.tsx` | My last mistakes, and the materials that help. |
| `WaitingExamList.tsx` | Exams I finished that have no mark yet. |
| `WhatToStudyCard.tsx` | Suggestions for what to study next. Each one can be done or hidden. |
| `markKinds.ts` | The name and the colour of each kind of mark. |

### studyPlan

| File | What it does |
|---|---|
| `AssistantFacts.tsx` | What the AI knows about me: only numbers, topic names and exam dates. |
| `AssistantMessages.tsx` | The messages of the AI chat, and the ready questions of an empty chat. |
| `AssistantPage.tsx` | Student: ask the AI about your own progress. The AI only gets numbers, topic names and dates. |
| `NewPlan.tsx` | Choose an exam or a course, the number of days and the minutes for each day. |
| `PlanChoice.tsx` | A question with a few numbers to choose from. |
| `PlanDay.tsx` | All tasks of one day. |
| `PlanDays.tsx` | One button for each day of the plan. Green is done, red is not done, purple is still to come. |
| `PlanHero.tsx` | The banner of the study plan: which day it is and how much is done. |
| `PlanView.tsx` | My study plan: choose a day and tick its tasks. It opens on today. |
| `ReadinessHero.tsx` | The banner of exam readiness: the score, the exam and the days that are left. |
| `ReadinessPage.tsx` | Student: how prepared they are for an upcoming exam (transparent formula, not a grade). |
| `ReadinessScoreCard.tsx` | Where the score is on the scale, and which numbers make the score. |
| `ReadinessTodoCard.tsx` | What to do before the exam. |
| `StartTaskModal.tsx` | Asks how to start a task: the recording first, or straight to the questions. |
| `StudyPlanPage.tsx` | Student: a day-by-day study plan built from weak topics and the next exam. |
| `dayState.ts` | The colour of a day or a task: green done, red not done, purple still to come. |

### styles

| File | What it does |
|---|---|
| `assistant.css` | Module 4: the AI assistant page. The chat itself uses the chat styles of the app. |
| `challenges.css` | Module 4: the challenges from classmates in the "Study this now" card. |
| `heatmap.css` | Module 4: the topic heatmap. Names stay on the left when the table scrolls. |
| `hero.css` | Module 4: the dark banner on top of every analytics page. The box itself is .hero-banner of the dashboard. |
| `layout.css` | Module 4: the columns of the pages and the next step card. |
| `marks.css` | Module 4: the cards with my marks. |
| `paper.css` | Module 4: the question bank, the recordings and the paper of a challenge. |
| `people.css` | Module 4: lists of students with their picture, their average and their weak topics. |
| `plan.css` | Module 4: the study plan. The day buttons, the task list and the new plan form. |
| `print-paper.css` | Module 4: the paper for the printer or the PDF. |
| `questions.css` | Module 4: the question quality table. |
| `readiness.css` | Module 4: exam readiness. The scale with three levels and the to-do list. |
| `ring.css` | Module 4: the score ring and the thin bars with a number. |
| `start-task.css` | Module 4: the window that asks how to start a task. |
| `topics.css` | Module 4: the topic cards and the study suggestions of the student. |
