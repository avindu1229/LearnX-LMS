# Module 3: questions, exams and results

Every file in one line. The text comes from the comment at the top of each file.

## Backend: `backend/LearnX.Api/Modules/Assessment/`

### Top folder

| File | What it does |
|---|---|
| `AssessmentModule.cs` | Module 3: question bank, exams, marking and results. This list tells ASP.NET which classes it may create for the controllers. |

### Exams

| File | What it does |
|---|---|
| `CancelExamController.cs` | Cancel a scheduled exam and tell the students why. |
| `EditExamController.cs` | Create an exam, or change its details while it is a draft. |
| `ExamAccess.cs` | Checks that the exam belongs to this lecturer and is still a draft. |
| `ExamInputs.cs` | The shape of the data: `ExamInput`, `ExamQuestionInput`, `ExamQuestionsInput`, `ScheduleInput`, `CancelInput`, `SuggestInput`. |
| `ExamListController.cs` | Lists of exams for lecturers: one course, or all my courses. |
| `ExamQuestionsController.cs` | Choose which questions are in the exam. |
| `ExamRow.cs` | One exam, as read from the database. |
| `ExamsController.cs` | One exam for lecturers: open it with its questions, or delete a draft. |
| `QuestionPicker.cs` | Reads random approved questions from the question bank. |
| `ScheduleExamController.cs` | Give an exam a start and end time. |
| `SuggestQuestionsController.cs` | Picks random approved questions by easy, medium and hard. |

### Integrity

| File | What it does |
|---|---|
| `IntegrityController.cs` | Integrity report of an exam, and the timeline of one attempt. |
| `IntegrityReader.cs` | Counts the exam events of every attempt. |
| `IntegrityRules.cs` | Counts unusual exam behaviour. The result is only "Review recommended". It never says that a student cheated. |

### Marking

| File | What it does |
|---|---|
| `AnswerOptions.cs` | Reads the options of MCQ questions (used on the marking and result pages). |
| `AnswerText.cs` | Turns a stored answer into words that people can read (used on the marking and result pages). |
| `AutoMarking.cs` | Marks MCQ, true/false and fill-in answers without a lecturer. |
| `LecturerExamAccess.cs` | Finds an exam or attempt only if it is from this lecturer's own course. |
| `MarkingController.cs` | The marking page: one student's answers next to the correct answers. |
| `MarkingInputs.cs` | The shape of the data: `MarkInput`, `MarksInput`, `ResultIdsInput`. |
| `MarkingQueueController.cs` | What a lecturer still has to mark, and the attempts of one exam. |
| `ResultCalculator.cs` | Marks the simple questions of an attempt and adds up the score. |
| `ResultRow.cs` | One result, as read from the database. |
| `SaveMarksController.cs` | Saves the marks and feedback of the lecturer. |

### Questions

| File | What it does |
|---|---|
| `AiQuestionsController.cs` | The AI writes question drafts. Students never see them before the lecturer approves them. |
| `EditQuestionController.cs` | Change or delete a question. A question that was already used in an exam is copied, so old exams stay the same. |
| `QuestionGenerator.cs` | Asks the AI for questions and turns its answer into our own question format. |
| `QuestionInputs.cs` | The shape of the data: `OptionInput`, `QuestionInput`, `QuestionStatusInput`, `BulkStatusInput`, `AiQuestionsInput`. |
| `QuestionLocks.cs` | A question that is used in an exam cannot be changed freely. |
| `QuestionModels.cs` | The shape of the data: `QuestionOptionDto`, `QuestionDto`. |
| `QuestionRows.cs` | The shape of the data: `QuestionRow`, `OptionRow`. |
| `QuestionRules.cs` | Checks that a question is complete before it is saved. |
| `QuestionSaver.cs` | Checks and saves questions with their options. |
| `QuestionStatusController.cs` | Approve or archive questions. Only approved questions can be used in exams. |
| `QuestionStore.cs` | Reads questions with their options. |
| `QuestionVersionsController.cs` | The old versions of a question. |
| `QuestionsController.cs` | Question bank: list, open and add questions. |

### Results

| File | What it does |
|---|---|
| `ExamResultsController.cs` | All results of one exam, with average, highest and lowest. |
| `ReleaseResultsController.cs` | Results go DRAFT → VERIFIED → RELEASED. Students see them only at the last step. |
| `ResultDetailController.cs` | One released result with correct answers and explanations. |
| `StudentResultsController.cs` | The student's own results. Only RELEASED results can be opened. |

### Shared

| File | What it does |
|---|---|
| `AssessmentRules.cs` | General exam rules. No database. |
| `AssessmentStore.cs` | Reads exams and attempts from the database. |

### TakeExam

| File | What it does |
|---|---|
| `AnswerStore.cs` | Reads and writes one saved answer. |
| `AttemptAccess.cs` | Finds an attempt only if it belongs to this student. |
| `AttemptCloseSteps.cs` | The first step of closing an attempt: change its status, only once. |
| `AttemptCloser.cs` | Closes an exam attempt: when the student submits, or when the time is over. |
| `AttemptExpiryService.cs` | Every minute, closes attempts whose time ran out (the student closed the browser, lost power, ...). |
| `AttemptInputs.cs` | The shape of the data: `AnswerInput`, `ClientEvent`, `EventsInput`. |
| `AttemptModels.cs` | The shape of the data: `StudentExamDto`, `AttemptOptionDto`, `AttemptAnswerDto`, `AttemptQuestionDto`, `AttemptDto`. |
| `AttemptReader.cs` | Builds the exam page for the student, with the saved answers. |
| `AttemptRows.cs` | The shape of the data: `AttemptRow`, `AnswerRow`. |
| `AttemptStarter.cs` | Creates a new attempt with its own question order and end time. |
| `AttemptsController.cs` | Start an exam, open it again and submit it. |
| `ExamEventsController.cs` | Notes when the student leaves the exam window and comes back. |
| `ExamXp.cs` | Gives XP for finishing an exam. |
| `SaveAnswerController.cs` | Saves one answer while the student writes the exam (autosave). |
| `StudentExamReader.cs` | Adds the student's own state to an exam: tries used, can start, result. |
| `StudentExamsController.cs` | The student's exam list. |

## Frontend: `frontend/src/modules/assessment/`

### Top folder

| File | What it does |
|---|---|
| `index.tsx` | The pages, sidebar links and dashboard cards of this module. |

### aiQuestions

| File | What it does |
|---|---|
| `AiQuestionsPage.tsx` | Lecturer: AI drafts questions from a topic's materials. Every draft must be approved before it can be used. |
| `DraftOptions.tsx` | What kind of questions the AI should write. |
| `EditDraftModal.tsx` | Change an AI question before it is approved. |
| `GenerateCard.tsx` | Ask the AI for new questions. |
| `ReviewDraftsCard.tsx` | The AI's questions. The lecturer checks each one. |
| `useAiDrafts.ts` | Asks the AI for questions, and approves or rejects them. |

### api

| File | What it does |
|---|---|
| `examsApi.ts` | Calls for building and scheduling exams (lecturer). |
| `markingApi.ts` | Calls for marking and releasing results (lecturer). |
| `markingTypes.ts` | The shape of the data: `StudentRef`, `AttemptRow`, `MarkingAnswer`, `MarkingView`, `ExamResults`, `IntegrityRow`. |
| `questionsApi.ts` | Calls for the lecturer's question bank. |
| `resultsApi.ts` | Calls for a student's own results. |
| `takeExamApi.ts` | Calls for sitting an exam (student). |

### exams

| File | What it does |
|---|---|
| `AttemptResultRow.tsx` | One student's attempt with score and status. |
| `AutoPickCard.tsx` | Lets the system choose questions by difficulty. |
| `ExamBuilderPage.tsx` | Lecturer: one exam. Details → Questions → Schedule, then Results and Integrity after students sit it. |
| `ExamForm.tsx` | The details of an exam. New exams and existing exams both use it. |
| `ExamFormFields.tsx` | Type, time, attempts and pass mark. |
| `ExamQuestionRow.tsx` | One question of the exam. |
| `ExamsPage.tsx` | Lecturer: every exam in their courses, with a button to build a new one. |
| `IntegrityTab.tsx` | Warning signs for each attempt. They are hints, not proof. |
| `NewExam.tsx` | Pick a course, fill in the details, then open the new exam. |
| `PickFromBankModal.tsx` | Pick approved questions from the question bank. |
| `QuestionRowButtons.tsx` | Move a question up or down, or take it out of the exam. |
| `QuestionsTab.tsx` | Which questions are in the exam, and how many marks each gives. |
| `ResultsTab.tsx` | Every attempt of this exam: mark it, check it and release the results. |
| `ScheduleTab.tsx` | Choose when students can sit the exam. |
| `ScheduledCard.tsx` | The exam already has a date: show it, with buttons to unschedule or cancel. |
| `useExamQuestionActions.ts` | Save, move and auto-pick the questions of an exam. |

### marking

| File | What it does |
|---|---|
| `AnswerToMark.tsx` | One question: the student's answer next to the model answer. |
| `FeedbackAndSave.tsx` | The comment for the whole exam, the total, and the save button. |
| `MarkAttemptPage.tsx` | Lecturer: mark one student's attempt question by question. |
| `MarkingPage.tsx` | Lecturer: choose an exam that students have sat, then mark, verify and release. |
| `MarkingQueueWidget.tsx` | Dashboard widget (lecturer): exams with answers to mark or results to release. |
| `MarksAndComment.tsx` | Type the marks and a comment for one answer. |
| `useMarks.ts` | Keeps the marks that the lecturer types, and saves them. |

### questions

| File | What it does |
|---|---|
| `AnswerOptionsEditor.tsx` | The answer options of a multiple choice question. |
| `BankQuestionList.tsx` | One page of questions. |
| `EditQuestionModal.tsx` | The window for a new or changed question. |
| `QuestionActions.tsx` | The buttons next to a question: edit, approve, reject and so on. |
| `QuestionBankPage.tsx` | Lecturer: all official questions of a course. New and edited questions are DRAFT until approved. |
| `QuestionFilters.tsx` | Search the question bank by topic, type, difficulty and status. |
| `QuestionForm.tsx` | Create or edit one question. The form changes with the question type. |
| `QuestionSettings.tsx` | Topic, type, difficulty, marks and language. |
| `QuestionView.tsx` | One question as the lecturer sees it (with the answer). |
| `useQuestionActions.ts` | Runs an action on a question, then loads the list again. |
| `useQuestionForm.ts` | Keeps what the lecturer types, and saves it. |

### results

| File | What it does |
|---|---|
| `ResultDetailPage.tsx` | Page with one released result: the marks and every question. |
| `ResultQuestion.tsx` | One question with my answer, the correct answer and the marks. |
| `ResultsPage.tsx` | Student: released results only. |

### shared

| File | What it does |
|---|---|
| `examTime.ts` | "In 2 h 5 min" / "5 min ago" style text for exam times. |
| `useCoursePick.tsx` | Course drop-down for lecturer pages. Picks the first course by default. |

### takeExam

| File | What it does |
|---|---|
| `ExamCard.tsx` | One exam in the list. |
| `ExamRunner.tsx` | The exam room: one question at a time, with a timer. |
| `ExamSideBar.tsx` | The time left, and a button for every question. |
| `QuestionButtons.tsx` | Previous and Next, and if the answer is saved. |
| `QuestionCard.tsx` | The question that the student answers now. |
| `StudentExamsPage.tsx` | Student: open, upcoming and past exams of their courses. |
| `SubmitExamModal.tsx` | Asks "are you sure?" before the exam is handed in. |
| `SubmittedPage.tsx` | The page after the exam is handed in. |
| `TakeExamPage.tsx` | Student: the online exam. The server owns the clock: the page only shows expiresAt − serverNow. |
| `UpcomingExamsWidget.tsx` | Dashboard widget (student): the next exams. |
| `useExamEvents.ts` | Tells the server which question is open, and when the student leaves the page. |
| `useExamTimer.ts` | Counts down, and hands in the exam when the student is ready or when the time is over. |
| `useSaveAnswer.ts` | Saves every answer while the student writes. Typed text waits a moment before it is saved. |
