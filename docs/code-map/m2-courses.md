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
| `TutorAnswerService.cs` | "AI Tutor": the AI answers like a friendly teacher, without reading the materials. |

### Courses

| File | What it does |
|---|---|
| `AdminCoursesController.cs` | Course list for admins, and the lecturers they can choose for a course. |
| `CourseDetailBuilder.cs` | Builds the full course answer (course + topics + my enrolment), used after every course action. |
| `CourseInputs.cs` | The shape of the data: `CourseInput`, `CourseStatusInput`, `EnrollInput`. |
| `CourseModels.cs` | The shape of the data: `CourseRow`, `CourseSummary`, `CourseDetail`, `CourseStudentDto`. |
| `CourseSettingsController.cs` | Change a course: edit its details, or publish and archive it. |
| `CourseStore.cs` | Reads courses from the database. Controllers check who may see them before calling this. |
| `CourseStudentStore.cs` | Reads the list of students in a course. |
| `CourseStudentsController.cs` | Students in a course: list them, and an admin can add or remove one. |
| `CoursesController.cs` | Courses: my courses, open one course, create a course. A course that is not yours answers 404, so nobody can guess ids. |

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

### Materials

| File | What it does |
|---|---|
| `AddMaterialController.cs` | Add a new material: a file, a note or a link. |
| `EditMaterialController.cs` | Edit a material or archive it. |
| `LearningProgressController.cs` | Student progress: mark a material as finished, and "continue learning". |
| `MaterialAccess.cs` | Finds a material only if this user may see it. |
| `MaterialFileController.cs` | Replace the file of a material, or read its text again. |
| `MaterialIndexer.cs` | Saves the text sections of a material in the database, so it can be searched. |
| `MaterialInputs.cs` | The shape of the data: `MaterialUpdateInput`, `MaterialForm`. |
| `MaterialModels.cs` | The shape of the data: `MaterialRow`, `MaterialDto`. |
| `MaterialNotifier.cs` | Tells the students of a course that there is a new material. |
| `MaterialStore.cs` | Reads one material from the database, and remembers when a student opened it. |
| `MaterialsController.cs` | Open learning materials: list, view and download. Students only see PUBLISHED materials of courses they are enrolled in. |
| `OfficeTextReader.cs` | Reads Word and PowerPoint files. They are zip files with XML inside. |
| `TextExtractor.cs` | Takes the text out of notes, PDF, Word, PowerPoint and text files, so search and the AI can use it. |
| `TextSection.cs` | One searchable piece of a material (about one page or ~1 500 characters). |
| `TextSplitter.cs` | Cuts long text into small sections. Small sections make search and AI answers more exact. |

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
| `EnrollmentService.cs` | Puts students into courses (owner: M2). M5 calls ActivateAsync(studentId, courseId, "PAYMENT") after a payment is approved; the admin screen uses source "ADMIN". |
| `LearningResources.cs` | One thing a student can study for a topic. Kind: MATERIAL, FLASHCARD_SET, PRACTICE, AI_TUTOR, PAST_PAPER. |
| `SharedTypes.cs` | The shape of the data: `PersonRef`, `SubjectRef`, `Lang`. |

### Subjects

| File | What it does |
|---|---|
| `SubjectModels.cs` | The shape of the data: `SubjectDto`, `SubjectInput`. |
| `SubjectStore.cs` | Reads subjects from the database. |
| `SubjectsController.cs` | Subjects: everyone signed in can read them, only an admin can change them. |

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
| `TopicsController.cs` | Topics of a course: list, add and rename. |

## Frontend: `frontend/src/modules/courses/`

### Top folder

| File | What it does |
|---|---|
| `index.tsx` | The pages, sidebar links and dashboard cards of this module. |

### admin

| File | What it does |
|---|---|
| `AdminCoursesPage.tsx` | Module 2 (admin): subjects, every course, assigning lecturers and enrolling a student by hand. |
| `CourseTable.tsx` | One page of courses. |
| `CoursesCard.tsx` | All courses, with search. |
| `EnrollForm.tsx` | Put a student into a course by hand. |
| `SubjectModal.tsx` | The window to add or change a subject. |
| `SubjectsCard.tsx` | All subjects. |

### aiTutor

| File | What it does |
|---|---|
| `AiChatPage.tsx` | AI tutor (mode TUTOR) and Ask My Course (mode COURSE) share this page. COURSE answers come only from the course's published materials and show their sources. |
| `AiTutorWidget.tsx` | Student dashboard teaser for the AI tutor (violet = AI). |
| `ChatList.tsx` | My chats, newest first. |
| `ChatOptions.tsx` | Choose the course and the answer language. |
| `ChatWindow.tsx` | The open chat: the messages and the box to type in. |
| `MessageList.tsx` | All messages of this chat. |
| `QuestionBox.tsx` | Type a question. Enter sends it, Shift+Enter makes a new line. |
| `useChat.ts` | Loads the messages of a chat, and sends new questions to the AI. |
| `useChatActions.ts` | Starts a new chat, or deletes one. |

### api

| File | What it does |
|---|---|
| `courseAdminApi.ts` | Calls for all courses and the students in them (admin). |
| `coursesApi.ts` | Calls for subjects, courses and topics. |
| `flashcardsApi.ts` | Calls for flashcards. |
| `materialsApi.ts` | Calls for learning materials. |
| `practiceApi.ts` | Calls for AI practice questions. |
| `sharedTypes.ts` | The shape of the data: `Lang`, `Difficulty`, `Paged`, `PersonRef`, `LearningResource`. |
| `tutorApi.ts` | Calls for the AI tutor and AI summaries. |

### coursePage

| File | What it does |
|---|---|
| `AddMaterialForm.tsx` | Add a file, a note or a link to a topic. |
| `AddMaterialModal.tsx` | The window to add a material. |
| `ContentTab.tsx` | All topics of the course with their materials. |
| `CourseDetailPage.tsx` | Module 2: one course. Students study it; the owner lecturer (or an admin) manages topics, materials and students. |
| `CourseHeader.tsx` | The course title, the lecturer and the buttons. |
| `CourseStats.tsx` | How many topics and students, and the price. |
| `EditCourseModal.tsx` | The window to change the course. |
| `EditMaterialForm.tsx` | Change the title, topic, language or status of a material. |
| `EditMaterialModal.tsx` | The window to change a material. |
| `MaterialButtons.tsx` | The lecturer's buttons for one material. |
| `MaterialContentFields.tsx` | A file, a note or a link: the form shows only the one you chose. |
| `MaterialRow.tsx` | One material in a topic. |
| `ProgressCard.tsx` | How many materials the student has finished. |
| `StudentsTab.tsx` | The students in this course. |
| `TopicButtons.tsx` | Move, rename or delete a topic, or add a material to it. |
| `TopicMaterials.tsx` | The materials inside one topic. |
| `TopicModal.tsx` | The window to add or rename a topic. |
| `TopicSection.tsx` | One topic. Click it to open or close it. |
| `useAddMaterial.ts` | Keeps what the person types, and sends the new material to the server. |
| `useContentActions.ts` | Move and delete topics, and publish or archive materials. |
| `useCourseStatus.ts` | Publishes or archives the course. |

### courses

| File | What it does |
|---|---|
| `CourseCard.tsx` | One course in the course list. |
| `CourseForm.tsx` | The form for a new course, or to change one. Admins can also choose the lecturer. |
| `CourseFormFields.tsx` | Everything the person can type in the course form. |
| `MyCoursesPage.tsx` | Module 2: "My courses" for students (enrolled) and lecturers (teaching). |
| `MyCoursesWidget.tsx` | Dashboard card: my first five courses. |

### flashcards

| File | What it does |
|---|---|
| `EditCards.tsx` | Change, add or remove cards. |
| `FlashcardsPage.tsx` | Students: their own flashcards plus the sets lecturers shared, with spaced review. Lecturers: AI drafts they review, edit and publish to the class. |
| `NewSetForm.tsx` | Let the AI write a set, or start an empty one. |
| `NewSetModal.tsx` | The window for a new set. |
| `NewSetOptions.tsx` | Topic, language and number of cards. |
| `OpenSetModal.tsx` | The window that shows one set. |
| `SetButtons.tsx` | Edit, publish or delete a set. |
| `SetCard.tsx` | One set of flashcards. Click it to open it. |
| `SetView.tsx` | One set: students study it, lecturers check it. |
| `StudyButtons.tsx` | How well did you know it? Easy cards come back later. |
| `StudyMode.tsx` | Shows one card at a time. Click to see the answer, then rate it. |

### materials

| File | What it does |
|---|---|
| `LecturerMaterialsPage.tsx` | Lecturer shortcut: pick a course to manage its topics and materials. |
| `MaterialViewer.tsx` | A note's text, or a link/file to open. Students can mark it done and ask the AI for a summary. |
| `SummaryBox.tsx` | "Summarise with AI" (violet = AI). Cached on the server per material, length and language. |
| `materialLook.ts` | The icon for each kind of material. |

### practice

| File | What it does |
|---|---|
| `AnswerFeedback.tsx` | Right or wrong, the correct answer and why. |
| `HistoryCard.tsx` | My earlier practice sets. |
| `NewPracticeCard.tsx` | Ask the AI for new practice questions. |
| `PracticeOptionsRow.tsx` | Course, topic, type, level, number and language. |
| `PracticePage.tsx` | AI practice questions and topic summaries. The server keeps the answers and marks them. |
| `PracticeQuestionCard.tsx` | One question with its answer options. |
| `PracticeRunner.tsx` | One practice set: answer the questions, then check them. |
| `practiceOptions.ts` | What kind of questions the student wants. |
| `usePracticeAnswers.ts` | Keeps my answers, and lets the server check them. |

### shared

| File | What it does |
|---|---|
| `courseLook.ts` | The colours of the course cards. |
