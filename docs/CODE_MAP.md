# Where is everything?

Start here when you want to find a part of the code.

```
backend/LearnX.Api/
  Program.cs        the start of the backend
  Startup/          sign-in, database, limits and services: everything Program.cs switches on
  Common/           used by all modules: AI, files, email, notifications, security, database
  Modules/          one folder per module, and inside it one folder per feature
  Sql/              the database tables
backend/LearnX.Tests/   small tests for the rules
frontend/src/
  main.tsx          the start of the frontend
  app/              the frame: page addresses, sidebar, top bar, who is signed in
  components/       buttons, cards, forms and charts that every page uses
  lib/              calls to the backend, dates and pop-up messages
  modules/          one folder per module, and inside it one folder per feature
  styles/           colours and looks
tools/              remove-demo-data.sql: deletes the demo people and courses, keeps the real ones
tests/api/          a test that uses the whole system like real people do
```

## Find a feature

Backend paths start at `backend/LearnX.Api/Modules/`, frontend paths at `frontend/src/modules/`.

| Feature | Backend | Frontend |
|---|---|---|
| Sign in, sign up, passwords | `Identity/SignIn` | `identity/signIn` |
| Landing page | none | `identity/landing` |
| My profile and devices | `Identity/Profile` | `identity/profile` |
| Users and lecturer approval (admin) | `Identity/Admin` | `identity/admin` |
| **Courses** | `Courses/Courses` | `courses/courses`, `courses/coursePage` |
| **Learning path (student course page)** | `Courses/LearningPath` | `courses/learningPath` |
| **Courses and their lecturers (admin)** | `Courses/Subjects`, `Courses/Courses` | `courses/admin` |
| **Classes (theory, revision, paper)** | `Courses/Packages`, `Courses/Shared/TopicAccess.cs` | `courses/admin`, `courses/classes` |
| **Months and the lessons inside** | `Courses/Months` | `courses/classes`, `courses/month` |
| **Live classes** | `Courses/LiveClasses` | `courses/liveClasses` |
| **Topics** | `Courses/Topics` | `courses/month` |
| **Tutes, papers, recordings** | `Courses/Materials` | `courses/month`, `courses/materials` |
| **AI tutor, Ask My Course** | `Courses/AiTutor`, `Courses/Search` | `courses/aiTutor` |
| **AI summaries** | `Courses/Summaries` | `courses/materials` |
| **AI practice questions** | `Courses/Practice` | `courses/practice` |
| **Flashcards** | `Courses/Flashcards` | `courses/flashcards` |
| Question bank, AI question drafts | `Assessment/Questions` | `assessment/questions`, `assessment/aiQuestions` |
| Make an exam | `Assessment/Exams` | `assessment/exams` |
| Take an exam | `Assessment/TakeExam` | `assessment/takeExam` |
| Mark an exam | `Assessment/Marking` | `assessment/marking` |
| Results | `Assessment/Results` | `assessment/results` |
| My progress | `Analytics/Student`, `Analytics/Recommendations` | `analytics/student` |
| Study plan, exam readiness, assistant | `Analytics/StudyPlan`, `Analytics/Readiness`, `Analytics/Assistant` | `analytics/studyPlan` |
| Class reports for lecturers | `Analytics/Lecturer` | `analytics/lecturer` |
| Notifications | `Engagement/Notifications` | `engagement/notifications` |
| Announcements | `Engagement/Announcements` | `engagement/announcements` |
| XP, badges, streaks, leaderboard | `Engagement/Achievements` | `engagement/achievements` |
| Course prices and the cart | `Engagement/Marketplace` | `engagement/marketplace`, `engagement/cart` |
| Payments and bank slips | `Engagement/Payments` | `engagement/payments`, `engagement/paymentReview` |
| Dashboards | `Dashboard` | `dashboard` |

**Bold** = Module 2.

## Every file in one line

[Module 1](code-map/m1-identity.md) · [Module 2](code-map/m2-courses.md) · [Module 3](code-map/m3-assessment.md) · [Module 4](code-map/m4-analytics.md) · [Module 5](code-map/m5-engagement.md) · [Dashboards](code-map/dashboards.md) · [Shared backend](code-map/shared-backend.md) · [Shared frontend](code-map/shared-frontend.md)

## Follow one click through the code

A student asks a question in **Ask My Course**:

1. `courses/aiTutor/QuestionBox.tsx`: the student types and presses Enter.
2. `courses/aiTutor/useChat.ts`: shows the question on the screen and sends it.
3. `courses/api/tutorApi.ts`: knows the address of the backend.
4. `Courses/AiTutor/ChatController.cs`: checks that the chat belongs to this student.
5. `Courses/AiTutor/CourseAnswerService.cs`: looks for the answer in the course materials, with `Courses/Search/CourseSearch.cs`.
6. `Common/Ai/AiService.cs`: checks the daily limit, asks the AI and logs the use.
7. `Courses/AiTutor/ConversationStore.cs`: saves the question and the answer.
8. `courses/aiTutor/MessageList.tsx`: shows the answer with its sources.

Every other feature works the same way: **page → api file → controller → store → database**, and back.

## Find code from the screen

Press **Ctrl+Shift+F** in VS Code and type the words you see on the screen. To find a page from its address (such as `/practice`), look in the module's `index.tsx`.
