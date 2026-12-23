# Module 2: courses and AI learning

Every file in one line. The text comes from the comment at the top of each file.

## Backend: `backend/LearnX.Api/Modules/Courses/`

### Top folder

| File | What it does |
|---|---|
| `CoursesModule.cs` | Module 2: subjects, courses, materials and the AI features. This list tells ASP.NET which classes it may create for the controllers. |

### AiTutor

| File | What it does |
|---|---|
| `AiStatusController.cs` | How much AI was used today: for the user, and for the admin. |
| `ChatController.cs` | Send a question to the AI and get the answer (AI Tutor and Ask My Course). |
| `ConversationController.cs` | One AI chat: open it or delete it. |
| `ConversationModels.cs` | The shape of the data: `NewConversationInput`, `NewMessageInput`, `ConversationRow`, `MessageRow`, `ChatMessageDto`. |
| `ConversationStore.cs` | Reads and saves AI chats in the database. |
| `ConversationsController.cs` | The user's AI chats: list and start. A chat belongs to one user. Nobody else can read it, not even an admin. |
| `CourseAnswerService.cs` | "Ask My Course": the AI answers only from the course materials and shows where the answer came from. |
| `StudentLessons.cs` | Tells the AI tutor which lessons the student has. |
| `TutorAnswerService.cs` | "AI tutor": a friendly teacher that knows the student's lessons and uses their notes. |

### Courses

| File | What it does |
|---|---|
| `AdminCoursesController.cs` | Admins see every course, the numbers and the courses that need a look. |
| `AssignLecturerController.cs` | An admin puts a lecturer into a course, with the classes the lecturer needs. |
| `CourseCreator.cs` | Saves a lecturer's place in a course. Makes the title and the code. |
| `CourseDetailBuilder.cs` | Builds the full course answer (course + topics + my enrolment), used after every course action. |
| `CourseInputs.cs` | The shape of the data: `CourseInput`, `AssignLecturerInput`, `CourseStatusInput`, `HideCourseInput`, `EnrollInput`. |
| `CourseModels.cs` | The shape of the data: `CourseRow`, `CourseSummary`, `CourseDetail`, `CourseStudentDto`. |
| `CourseOverviewModels.cs` | The numbers at the top of the admin page. |
| `CourseOverviewStore.cs` | Reads these numbers from the database. |
| `CourseStatusController.cs` | The lecturer publishes their own course, or archives it. |
| `CourseStore.cs` | Reads courses from the database. Controllers check who may see them before calling this. |
| `CourseStudentStore.cs` | Reads the list of students in a course. |
| `CourseStudentsController.cs` | Students in a course: list them, and an admin can add or remove one. |
| `CoursesController.cs` | Courses: my courses, and open one course. A course that is not yours answers 404, so nobody can guess ids. |
| `EditCourseController.cs` | An admin changes the details of a lecturer's course, or removes a lecturer who has not started. |
| `LecturerOptionsStore.cs` | The lecturers that an admin can choose for a course. |
| `HideCourseController.cs` | An admin hides a course that has a problem, or shows it again. |

### Flashcards

| File | What it does |
|---|---|
| `CreateFlashcardsController.cs` | Make a new flashcard set: by hand or with the AI. |
| `EditFlashcardsController.cs` | Change the title and the cards of a set. |
| `FlashcardAccess.cs` | Who may see a flashcard set. |
| `FlashcardGenerator.cs` | Asks the AI to write flashcards from the topic or material text. |
| `FlashcardInputs.cs` | The shape of the data: `CardInput`, `GenerateFlashcardsInput`, `CreateFlashcardsInput`, `UpdateFlashcardsInput`, `ReviewInput`. |
| `FlashcardModels.cs` | The shape of the data: `FlashcardSetRow`, `FlashcardDto`, `FlashcardSetDto`. |
| `FlashcardSaver.cs` | Saves a new flashcard set with its cards. |
| `FlashcardStore.cs` | Reads flashcard sets and cards. |
| `FlashcardsController.cs` | Flashcard sets: list, open and delete. Students make PRIVATE sets. A lecturer's sets are SHARED with the course. |
| `Leitner.cs` | The Leitner method: cards you know come back later, cards you forget come back soon. |
| `PublishFlashcardsController.cs` | A lecturer checks a set first, then publishes it for students, or archives it. |
| `ReviewController.cs` | Learn with flashcards: which cards are due, and how well the student knew a card. |
| `ReviewStore.cs` | Saves reviews and gives XP for 10 cards in one day. |

### LearningPath

| File | What it does |
|---|---|
| `LearningPathController.cs` | The learning path of a student: the stops of one course, and the progress in all courses. |
| `LearningPathModels.cs` | The shape of the data: `PathStopRow`, `StopStars`, `PathStop`, `CourseProgress`. |
| `LearningPathRules.cs` | When does a student get a star? Change the 80% here. |
| `LearningPathStore.cs` | Reads how far a student is. |

### Materials

| File | What it does |
|---|---|
| `AddMaterialController.cs` | Add a new material: a file, a note, a link or a recording. |
| `EditMaterialController.cs` | Edit a material or archive it. |
| `LearningProgressController.cs` | Student progress: mark a material as finished, and "continue learning". |
| `MaterialAccess.cs` | Finds a material only if this user may see it. |
| `MaterialFileController.cs` | Replace the file of a material, or read its text again. |
| `MaterialIndexer.cs` | Saves the text sections of a material in the database, so it can be searched. |
| `MaterialInputs.cs` | The shape of the data: `MaterialUpdateInput`, `MaterialForm`. |
| `MaterialModels.cs` | The shape of the data: `MaterialRow`, `MaterialDto`. |
| `MaterialStore.cs` | Reads one material from the database, and remembers when a student opened it. |
| `MaterialsController.cs` | Open learning materials: list, view and download. Students only see PUBLISHED materials of courses they are enrolled in. |
| `OfficeTextReader.cs` | Reads Word and PowerPoint files. They are zip files with XML inside. |
| `TextExtractor.cs` | Takes the text out of notes, PDF, Word, PowerPoint and text files, so search and the AI can use it. |
| `TextSection.cs` | One searchable piece of a material (about one page or ~1 500 characters). |
| `TextSplitter.cs` | Cuts long text into small sections. Small sections make search and AI answers more exact. |

### LiveClasses

| File | What it does |
|---|---|
| `EditLiveClassController.cs` | The lecturer adds, changes and deletes live classes. |
| `LiveClassModels.cs` | The shape of the data: `LiveClassDto`, `LiveClassInput`. |
| `LiveClassSaver.cs` | Saves and deletes live classes. |
| `LiveClassStore.cs` | Reads the next live classes. |
| `LiveClassesController.cs` | The lists of live classes, for a course and for me. |

### Packages

| File | What it does |
|---|---|
| `OpenMonthController.cs` | An admin opens one month of a course for a student by hand. |
| `PackageModels.cs` | The shape of the data: `PackageDto`, `PackageInput`, `ClassRequestInput`, `OpenMonthInput`. |
| `PackageStore.cs` | Reads packages from the database. |
| `PackagesController.cs` | The classes of a lecturer: list them. Only an admin adds, changes and deletes them. |
| `ClassNames.cs` | The usual classes: theory, revision, paper. |
| `ClassRequestController.cs` | A lecturer asks for one more class. The admins get a message. |

### Practice

| File | What it does |
|---|---|
| `PracticeCheckController.cs` | Marks the student's answers. This works once for each set. |
| `PracticeController.cs` | Practice questions made by the AI: create a set, list my sets and open one. The answers stay on the server until the student has checked the set. |
| `PracticeGenerator.cs` | Asks the AI to write practice questions about a topic. |
| `PracticeModels.cs` | The shape of the data: `PracticeInput`, `PracticeAnswer`, `PracticeCheckInput`, `PracticeSetRow`, `PracticeQuestionRow`. |
| `PracticeRules.cs` | Rules for practice questions: which AI questions we accept, and how answers are marked. No database, no AI. |
| `PracticeSaver.cs` | Saves a new practice set with its questions. |
| `PracticeStore.cs` | Reads practice sets. Correct answers are hidden until the set was checked. |
| `QuestionChecker.cs` | Checks one AI question of each type. A question with a wrong shape is not used. |
| `ValidQuestion.cs` | A practice question after validation, ready to save. |

### Search

| File | What it does |
|---|---|
| `CourseSearch.cs` | Searches the PUBLISHED materials of a course with PostgreSQL full-text search. It also works for Sinhala. |
| `MaterialTextReader.cs` | Reads all text of one material or one topic for the AI (summaries, practice and flashcards). |
| `SearchHit.cs` | One text section of a material that matched a search. |
| `SearchHitText.cs` | Shows a found section to the AI (numbered text) and to the user (as a source). |
| `SourceDto.cs` | A piece of course material that matched a question, shown to the student as a source. |

### Shared

| File | What it does |
|---|---|
| `AiJson.cs` | Reads JSON that the AI wrote. We never trust it: missing or wrong parts become null. |
| `AiPrompts.cs` | The instructions we send to the AI. Change the words here to change how the AI answers. |
| `CourseAccess.cs` | Ownership checks shared by every module (owner: M2). |
| `MonthAccessService.cs` | Opens one month of a package for a student. M5 can call it after a payment. |
| `MonthNotifier.cs` | Sends news only to students who can open the month. |
| `TopicAccess.cs` | Who may open the lessons of one topic. |
| `EnrollmentService.cs` | Puts students into courses (owner: M2). M5 calls ActivateAsync(studentId, courseId, "PAYMENT") after a payment is approved; the admin screen uses source "ADMIN". |
| `LearningResources.cs` | One thing a student can study for a topic. Kind: MATERIAL, FLASHCARD_SET, PRACTICE, AI_TUTOR, PAST_PAPER. |
| `SharedTypes.cs` | The shape of the data: `PersonRef`, `SubjectRef`, `Lang`. |

### Subjects

| File | What it does |
|---|---|
| `SubjectModels.cs` | The shape of the data: `SubjectDto`, `SubjectInput`. |
| `SubjectStore.cs` | Reads subjects from the database. |
| `SubjectsController.cs` | The courses, for example Physics (a subject in the code). Everyone can read them, only an admin can change them. |

### Summaries

| File | What it does |
|---|---|
| `SummaryController.cs` | AI summary of one material or one topic. A summary is made once and then reused. |
| `SummaryInput.cs` | Which topic or material to summarise, how long, and in which language. |
| `SummaryStore.cs` | Reads and saves AI summaries, so the same text is not sent to the AI twice. |

### Topics

| File | What it does |
|---|---|
| `TopicModels.cs` | The shape of the data: `TopicDto`, `TopicInput`, `TopicOrderInput`. |
| `TopicOrderController.cs` | Topics of a course: change their order, or delete one that is empty. |
| `TopicStore.cs` | Reads topics from the database. |
| `TopicsController.cs` | Topics of a course: list, add and change. |

## Frontend: `frontend/src/modules/courses/`

### Top folder

| File | What it does |
|---|---|
| `index.tsx` | The pages, sidebar links and dashboard cards of this module. |

### admin

| File | What it does |
|---|---|
| `AdminCoursesPage.tsx` | The admin's page with every course, for example Physics. |
| `SubjectCard.tsx` | One course on the admin's page. |
| `AddCourseCard.tsx` | The empty card that opens the form for a new course. |
| `AdminCoursePage.tsx` | One course with its lecturers and their classes. |
| `SubjectHeader.tsx` | The top of one course: name, edit, delete, assign. |
| `AssignLecturerModal.tsx` | The window to put a lecturer into a course. |
| `ClassCheckboxes.tsx` | Choose one or more classes. |
| `LecturerCard.tsx` | One lecturer in a course, with the buttons of the admin. |
| `LecturerClasses.tsx` | The classes of one lecturer as small labels. |
| `AddClassForm.tsx` | The admin adds a class, for example a paper class. |
| `CourseDetailsForm.tsx` | The form in that window. |
| `EditCourseModal.tsx` | The window where an admin changes the title, grade and other details. |
| `CourseTotals.tsx` | Four numbers about all courses. |
| `HideCourseModal.tsx` | Asks the admin why the course must be hidden. |
| `NeedsLookCard.tsx` | Published courses with empty topics or no students. |
| `EnrollForm.tsx` | Put a student into a course by hand: the whole course or one month. |
| `OpenWhat.tsx` | The choice between the whole course and one month. |
| `SubjectModal.tsx` | The window to add or rename a course. |

### aiTutor

| File | What it does |
|---|---|
| `AiChatPage.tsx` | AI tutor (mode TUTOR) and Ask my course (mode COURSE) share this page. |
| `AiTutorWidget.tsx` | Student dashboard teaser for the AI tutor (violet = AI). |
| `ChatList.tsx` | My chats, newest first. |
| `ChatWindow.tsx` | The open chat: the messages and the box to type in. |
| `ChatWelcome.tsx` | An empty chat: choose a topic, then click a ready question. |
| `chatIdeas.ts` | The ready questions, and the short questions after an answer. Change the words here. |
| `MessageList.tsx` | All messages of this chat. |
| `MessageBubble.tsx` | One message, and the moving dots while the AI writes. |
| `SourceList.tsx` | The notes that the AI used for its answer. |
| `QuestionBox.tsx` | Type a question. Enter sends it, Shift+Enter makes a new line. |
| `useChat.ts` | Loads the messages of a chat, and sends new questions to the AI. |
| `useChats.ts` | My saved chats: open, start and delete one. |

### api

| File | What it does |
|---|---|
| `courseAdminApi.ts` | Calls for all courses and the students in them (admin). |
| `coursesApi.ts` | Calls for subjects, courses and topics. |
| `flashcardsApi.ts` | Calls for flashcards. |
| `learningPathApi.ts` | Calls for the learning path. |
| `liveClassesApi.ts` | Calls for live classes. |
| `packagesApi.ts` | Calls for packages, and for opening a month. |
| `materialsApi.ts` | Calls for learning materials. |
| `practiceApi.ts` | Calls for AI practice questions. |
| `sharedTypes.ts` | The shape of the data: `Lang`, `Difficulty`, `Paged`, `PersonRef`, `LearningResource`. |
| `tutorApi.ts` | Calls for the AI tutor and AI summaries. |

### coursePage

| File | What it does |
|---|---|
| `AddMaterialForm.tsx` | Add a file, a note or a link to a topic. |
| `AddMaterialModal.tsx` | The window to add a material. |
| `AskForClassCard.tsx` | The lecturer asks the admins for one more class. |
| `ClassCard.tsx` | One class with its months and topics. |
| `ClassesTab.tsx` | The classes of this lecturer. |
| `ContentTab.tsx` | All topics of the course with their materials. |
| `CourseDetailPage.tsx` | Opens the learning path for students, or the topics list for the lecturer and the admin. |
| `CourseHeader.tsx` | The top of the course page for a lecturer or an admin. |
| `CourseFacts.tsx` | Topics, students and the monthly fee in the banner. |
| `NoTopics.tsx` | Shown when the course has no topics yet. |
| `StaffCourse.tsx` | The course page for its lecturer (can change) and for an admin (can only look). |
| `EditMaterialForm.tsx` | Change the title, topic, language or status of a material. |
| `EditMaterialModal.tsx` | The window to change a material. |
| `MaterialButtons.tsx` | The lecturer's buttons for one material. |
| `MaterialContentFields.tsx` | A file, a note or a link: the form shows only the one you chose. |
| `MaterialRow.tsx` | One material in a topic. |
| `StudentsTab.tsx` | The students in this course. |
| `TopicButtons.tsx` | Move, change or delete a topic. |
| `TopicModal.tsx` | The window to add or change a topic. |
| `TopicForm.tsx` | The form inside that window. |
| `TopicMonthFields.tsx` | Choose the package and the month of a topic. |
| `TopicsBoard.tsx` | The road of topics on the left, and the open topic on the right. |
| `TopicStops.tsx` | The topics as stops on a road. |
| `TopicPanel.tsx` | The open topic with its materials. |
| `topicStatus.ts` | Says how far a topic is: published, only drafts, or empty. |
| `CourseTodo.tsx` | Tells the lecturer what is still missing in the course. |
| `useAddMaterial.ts` | Keeps what the person types, and sends the new material to the server. |
| `useContentActions.ts` | Move and delete topics, and publish or archive materials. |
| `useCourseStatus.ts` | Publishes or archives the course. |

### courses

| File | What it does |
|---|---|
| `CourseCard.tsx` | One course in the course list. |
| `MyCoursesPage.tsx` | Module 2: "My courses" for students (enrolled) and lecturers (teaching). |
| `MyCoursesWidget.tsx` | Dashboard card: my first five courses. |

### flashcards

| File | What it does |
|---|---|
| `FlashcardsPage.tsx` | Shows all sets, one open set, or the cards for today. |
| `FlashcardsHome.tsx` | The banner with the cards for today, and all sets of one course. |
| `SetCard.tsx` | One set. It looks like a small pile of cards. |
| `OpenSet.tsx` | One open set: students study it, lecturers check it. |
| `TodayReview.tsx` | All cards that are for today, from every set of the course. |
| `StudyMode.tsx` | Shows one card at a time. |
| `useStudy.ts` | Keeps the pile of cards and saves how well you knew each one. |
| `FlipCard.tsx` | The big card that turns around. |
| `RatingButtons.tsx` | How well did you know it? Four buttons from red to green. |
| `StudyDone.tsx` | The end of a study round. |
| `CardPairs.tsx` | All cards with front and back side by side, for the lecturer. |
| `SetButtons.tsx` | Edit, publish or delete a set. |
| `EditCards.tsx` | Change, add or remove cards. |
| `NewSetForm.tsx` | Let the AI write a set, or start an empty one. |
| `NewSetOptions.tsx` | Topic, language and number of cards. |

### learningPath

| File | What it does |
|---|---|
| `StudentCourse.tsx` | The course page of a student: the banner, the road and the open topic. |
| `useLearningPath.ts` | Loads my progress and the materials, one stop for each topic. |
| `nextStep.ts` | Decides what the student should do now. |
| `NextStepButton.tsx` | The one big button that shows the next step. |
| `PathProgress.tsx` | The ring and the stars in the banner. |
| `PathRoad.tsx` | The road with one stop for each topic, and a trophy at the end. |
| `roadShape.ts` | Where the stops are, and how the road turns. |
| `PathStop.tsx` | One circle on the road with the topic name. |
| `StopStars.tsx` | The three stars of a topic. |
| `LockedStop.tsx` | Shown in a topic when its month is not open for the student. |
| `StopPanel.tsx` | Everything inside the open topic: read, practise and ask. |
| `StopTask.tsx` | One thing to do in a topic. |

### liveClasses

| File | What it does |
|---|---|
| `LiveClassForm.tsx` | Add or change a live class: title, time, Zoom link, who can join. |
| `LiveClassRow.tsx` | One live class with its join button, or a lock. |
| `LiveClassesCard.tsx` | The next live classes of a student. |
| `LiveClassesTab.tsx` | The live classes of a course, for its lecturer. |

### materials

| File | What it does |
|---|---|
| `LecturerMaterialsPage.tsx` | Lecturer shortcut: pick a course to manage its topics and materials. |
| `OpenMaterialButton.tsx` | The button that opens a file, a link or a recording. |
| `MaterialViewer.tsx` | A note's text, or a file, link or recording to open. Students can mark it done and ask the AI for a summary. |
| `SummaryBox.tsx` | "Summarise with AI" for one topic or one material. |
| `materialLook.ts` | The icon for each kind of material. |

### practice

| File | What it does |
|---|---|
| `PracticePage.tsx` | Shows the page to start a practice, or the open practice. |
| `PracticeSetup.tsx` | Start a practice: choose the topic, then the questions. |
| `TopicPicker.tsx` | The topics as cards, with my stars and best score. |
| `PracticeOptionsRow.tsx` | Type, level, number and language of the questions. |
| `practiceOptions.ts` | The choices for a practice, and the score for the third star. |
| `PracticeRunner.tsx` | One question on the screen at a time. |
| `QuestionSteps.tsx` | One small bar for each question. |
| `AnswerInput.tsx` | Where the student answers: big buttons or a text box. |
| `usePracticeAnswers.ts` | Keeps my answers, and lets the server check them. |
| `PracticeResultView.tsx` | The score, what to do next, and all answers. |
| `AnswerReview.tsx` | One question after the check: my answer, the correct answer and why. |
| `HistoryCard.tsx` | My earlier practices in this course. |

### shared

| File | What it does |
|---|---|
| `courseLook.ts` | The colour, icon and drawing of each course. Add a new subject here. |
| `coverArt.tsx` | The line drawings on the course covers. |
| `CourseCover.tsx` | The cover picture on a course card. |
| `CourseBanner.tsx` | The big top of a course page. |
| `StudyBanner.tsx` | The big top of the AI tutor, Practice and Flashcards pages. |
| `studyArt.tsx` | The line drawings for these banners. |
| `ClassPicker.tsx` | Buttons to look into one class: theory, revision or paper. |
| `GradeField.tsx` | Choose the school grade. |
| `Choices.tsx` | A question with a few answers as buttons. |
| `CourseChoices.tsx` | All my courses as buttons. |
| `LanguageChoices.tsx` | English, Sinhala or Singlish as buttons. |
| `TopicMonth.tsx` | The month and package of a topic, as small text. |
| `JoinCourseFirst.tsx` | Shown to a student who has no course yet. |
