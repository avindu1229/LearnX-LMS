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
| `MaterialSaver.cs` | Saves a new material in the database. |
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

### Months

| File | What it does |
|---|---|
| `ClassAccess.cs` | Who may look at the months of a class. Looking is not opening: the lessons of a closed month stay closed. |
| `ClassPagesController.cs` | The pages of a class: its months, and the lessons of one month. |
| `LessonCounts.cs` | The SQL that says what a material is, and that counts tutes, papers and recordings. Used by classes and months. |
| `LessonsReader.cs` | Puts the page of one month together: topics, tutes, papers, recordings and live classes. |
| `MonthModels.cs` | The shape of the data: `MonthDto`, `ClassWithCourse`, `ClassPage`, `LessonsPage`, `MonthInput`, `MonthTitleInput`. |
| `MonthStore.cs` | Reads the months of a class from the database. |
| `MonthsController.cs` | The lecturer adds a month to a class, gives it a title, or deletes an empty one. |

### Packages

| File | What it does |
|---|---|
| `ActivateMonthController.cs` | An admin activates one month in every class of a course, for example after a receipt on WhatsApp. |
| `OpenMonthController.cs` | An admin opens one month of a course for a student by hand. |
| `PackageModels.cs` | The shape of the data: `PackageDto`, `PackageInput`, `ClassRequestInput`, `OpenMonthInput`, `ActivateMonthInput`. |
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
| `DeleteTopicController.cs` | Deletes a topic that has nothing inside. |
| `TopicContent.cs` | What is still inside a topic, and the message for the lecturer. |
| `TopicModels.cs` | The shape of the data: `TopicDto`, `TopicInput`, `TopicOrderInput`. |
| `TopicOrderController.cs` | Topics of a course: change their order. |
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
| `AddClassForm.tsx` | The admin adds a class, for example a paper class. |
| `AddCourseCard.tsx` | The empty card that opens the form for a new course. |
| `AdminCoursePage.tsx` | One course with its lecturers and their classes. |
| `AdminCoursesPage.tsx` | The admin's page with every course, for example Physics. |
| `AssignCard.tsx` | The empty card after the lecturers, to assign one more. |
| `AssignLecturerModal.tsx` | The window to put a lecturer into a course. |
| `ClassCheckboxes.tsx` | Choose one or more classes. |
| `ClassTile.tsx` | One class of a lecturer, with its colour and what is inside. |
| `CourseDetailsForm.tsx` | The form in that window. |
| `CourseTotals.tsx` | Four numbers about all courses. |
| `EditCourseModal.tsx` | The window where an admin changes the title, grade and other details. |
| `EnrollForm.tsx` | Activate a course for a student by hand: one month or the whole course. |
| `HideCourseModal.tsx` | Asks the admin why the course must be hidden. |
| `LecturerButtons.tsx` | What the admin can do with one lecturer. |
| `LecturerCard.tsx` | One lecturer in a course: grade, students, classes and buttons. |
| `LecturerClasses.tsx` | The classes of one lecturer as small tiles. |
| `NeedsLookCard.tsx` | Published courses with empty topics or no students. |
| `OpenWhat.tsx` | The choice between the whole course and one month. |
| `SubjectBanner.tsx` | The big top of one course: drawing, name, buttons and three numbers. |
| `SubjectCard.tsx` | One course on the admin's page. |
| `SubjectHeader.tsx` | The top of one course: name, edit, delete, assign. |
| `SubjectModal.tsx` | The window to add or rename a course. |

### aiTutor

| File | What it does |
|---|---|
| `AiChatPage.tsx` | AI tutor (mode TUTOR) and Ask my course (mode COURSE) share this page. |
| `AskMyCourseRedirect.tsx` | "Ask my course" is now part of the AI tutor: old links to /ask-my-course go to /ai-tutor. |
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
| `monthsApi.ts` | Calls for the class cards, the months and the lessons of a month. |
| `packagesApi.ts` | Calls for packages, and for opening a month. |
| `materialsApi.ts` | Calls for learning materials. |
| `practiceApi.ts` | Calls for AI practice questions. |
| `sharedTypes.ts` | The shape of the data: `Lang`, `Difficulty`, `Paged`, `PersonRef`, `LearningResource`. |
| `tutorApi.ts` | Calls for the AI tutor and AI summaries. |

### classes

| File | What it does |
|---|---|
| `CourseLessons.tsx` | The lessons of a course: choose a class, then click a month. |
| `ClassCards.tsx` | The classes of a course as a row of buttons: theory, revision, paper. |
| `ClassMonths.tsx` | The months of the chosen class. |
| `MonthGrid.tsx` | The months as boxes, and the box to add a month. |
| `MonthCounts.tsx` | How many live classes, recordings, tutes and papers a month has. |
| `AddMonthCard.tsx` | The box with a dashed line to add a month. |
| `usePrices.ts` | Loads the price of each month for the lecturer. |
| `MonthCard.tsx` | One month as a box. A click opens its own page. |
| `YearChoice.tsx` | Buttons to choose a year, for a class with many months. |
| `PriceTag.tsx` | The price of a month as a small label. |
| `MonthPriceFields.tsx` | The month and its price, next to each other in the form. |
| `PriceModal.tsx` | The window to change the price of a month, or to stop selling it. |
| `monthPrices.ts` | Finds and saves the price of a month. |
| `MonthModal.tsx` | The window to add a month: the month, its price and its first topic, all together. |
| `AskForClassModal.tsx` | Only an admin adds classes. Here the lecturer asks for one. |
| `usePlace.ts` | Remembers the chosen class and open lesson in the address, and makes the address of a month. |
| `classLook.ts` | The colour and icon of each type of class, and which month a page starts with. |

### coursePage

| File | What it does |
|---|---|
| `CourseDetailPage.tsx` | One course. Students, and the lecturer or an admin, each get their own page. |
| `SaleSteps.tsx` | For the lecturer: can students buy this course, and what to do next. |
| `NextSteps.tsx` | Steps in a row. Only the next one shows how to do it. |
| `saleRules.ts` | The three things a course needs before it shows in the Course marketplace. |
| `CourseSettings.tsx` | The Settings tab: ask for a class, archive the course. |
| `ArchiveCourse.tsx` | Takes a course away from students. It always asks first. |
| `CourseHeader.tsx` | The top of the course page for a lecturer or an admin. |
| `NoTopics.tsx` | Shown to a student while the course has no topics yet. |
| `SaleStatus.tsx` | One line on the lecturer's course card: can students buy this course, and if not, what is missing? |
| `StaffCourse.tsx` | The course page for its lecturer, who manages the content, and for an admin, who can only look. |
| `StudentsTab.tsx` | The students in this course. Only the lecturer gets the link to a student's insight page. |
| `useCourseStatus.ts` | Publishes or archives the course. |

### courses

| File | What it does |
|---|---|
| `CourseCard.tsx` | One course in the course list. |
| `MyCoursesPage.tsx` | Module 2: "My courses" for students (enrolled) and lecturers (teaching). |
| `ArchivedCourses.tsx` | The lecturer's archived courses. Open one to put it back. |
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
| `StudentCourse.tsx` | The course page of a student: the banner, the lessons and the learning path. |
| `PathTab.tsx` | The learning path: the road of topics, and the open topic next to it. |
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
| `LiveTimeField.tsx` | When a live class starts: only the time, or the date and the time. |
| `WhoCanJoin.tsx` | Choose the class of a live class, or every student. |
| `monthLimits.ts` | The first and the last minute of a month, for the date field. |
| `LiveClassRow.tsx` | One live class with its join button, or a lock. |
| `LiveClassesCard.tsx` | The next live classes of a student. |

### materials

| File | What it does |
|---|---|
| `OpenMaterialButton.tsx` | The button that opens a file, a link or a recording. |
| `MaterialViewer.tsx` | A note's text, or a file, link or recording to open. Students can mark it done and ask the AI for a summary. |
| `SummaryBox.tsx` | "Summarise with AI" for one topic or one material. |
| `LessonFlashcardsBox.tsx` | "Flashcards from this lesson": the AI writes cards from one tute or paper only. |
| `materialLook.ts` | The icon for each kind of material. |

### month

| File | What it does |
|---|---|
| `AddLessonForm.tsx` | Add a tute, a paper or a recording to this month. |
| `AddLessonSteps.tsx` | Add a lesson in three steps: the date, the type, the details. |
| `DayPicker.tsx` | A small calendar of one month to choose the day of the lesson. |
| `LessonTypes.tsx` | Four big buttons: live class, recording, tute or paper. |
| `MonthPage.tsx` | The page of one month. |
| `MonthContent.tsx` | Everything on that page: banner, lessons and topics. |
| `MonthBanner.tsx` | The big top of a month page. |
| `MonthTools.tsx` | For the lecturer, in the banner: the price, and delete an empty month. |
| `DateBlock.tsx` | The date of a lesson as a small calendar leaf: weekday, day and month. |
| `EditLessonForm.tsx` | Change the title, date, type, topic, language or status of a lesson. |
| `LessonButtons.tsx` | The lecturer's buttons on one lesson card. |
| `LessonCard.tsx` | One tute, paper or recording, with its date. |
| `LessonFilter.tsx` | Buttons to see only live classes, recordings, tutes or papers. The number says how many there are. |
| `LessonList.tsx` | The lessons as a list, in the order of their dates. |
| `LessonPlaceFields.tsx` | The topic, the language, and if students can see the lesson. |
| `LessonWindow.tsx` | The one window of a month. It shows the form that the lecturer asked for. |
| `LessonsView.tsx` | The lessons of one month, in the order of their dates. The lecturer adds and changes them, a student opens them. |
| `LiveCard.tsx` | One live class: when it starts, and the button to join it with Zoom. |
| `MaterialContentFields.tsx` | The file, note or link: the form shows only the one you chose. |
| `LockedMonth.tsx` | Shown on a month that the student does not have, with a link to the Course marketplace. |
| `OpenLessons.tsx` | The lessons without a month. Every student of the course can open them. |
| `TopicField.tsx` | Choose the topic of a lesson, or type the name of a new topic. |
| `TopicForm.tsx` | Add a topic, or change its name and its month. |
| `lessonForms.ts` | Which form opens to change a lesson, or to add a recording. |
| `TopicNav.tsx` | The topics of a month as a list. A click shows the content of the topic. |
| `TopicHead.tsx` | The top of the chosen topic: name, practise, ask, and the lecturer's menu. |
| `TopicLessons.tsx` | Everything in one topic, in groups: videos, tutes, papers. |
| `TopicMonthFields.tsx` | Choose the class and the month of a topic. |
| `lessonLook.ts` | The name, icon and colour of each type. The colour is a class in lesson-cards.css. |
| `useAddLesson.ts` | Keeps what the lecturer types, and sends the new tute, paper or recording to the server. |
| `useLessonActions.ts` | What the lecturer can do with one click: publish, remove, and move or delete a topic. |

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
| `Choices.tsx` | A question with a few answers as buttons. |
| `ClassPicker.tsx` | Buttons to look into one class: theory, revision or paper. |
| `CourseBanner.tsx` | The big top of a course page. |
| `CourseChoices.tsx` | All my courses as buttons. |
| `CourseCover.tsx` | The cover picture on a course card. |
| `BannerFacts.tsx` | Two or three big numbers on the right side of a banner. |
| `courseLook.ts` | The colour, icon and drawing of each course. Add a new subject here. |
| `coverArt.tsx` | The line drawings on the course covers. |
| `GradeField.tsx` | Choose the school grade. |
| `initials.ts` | The first letters of a name, for the round picture. |
| `JoinCourseFirst.tsx` | Shown to a student who has no course yet. |
| `LanguageChoices.tsx` | English, Sinhala or Singlish as buttons. |
| `studyArt.tsx` | The line drawings for these banners. |
| `StudyBanner.tsx` | The big top of the AI tutor, Practice and Flashcards pages. |
| `TopicMonth.tsx` | The month and package of a topic, as small text. |
