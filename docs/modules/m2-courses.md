# M2: Course & AI Learning

**Code:** `backend/LearnX.Api/Modules/Courses/` · `frontend/src/modules/courses/` · migrations `200–299`

**You own the shared core tables** `subjects`, `courses`, `course_topics` and `enrollments` (`Sql/002_courses_core.sql`). M3, M4 and M5 all use them, so announce any change in the group chat before making it.

The course model with packages and months, and what Module 5 still has to do: [M2-course-model.md](../plan/M2-course-model.md).

## Already there

- The core tables, with demo data: Science and Mathematics; SCI-101 with 3 topics; MAT-101 with 2 topics.
- `CourseAccess.IsCourseLecturerAsync` and `IsEnrolledAsync`, the ownership checks every module uses.
- `GET /api/courses/mine`, which returns a student's active enrolments or a lecturer's own courses, the `/courses` page, and a dashboard widget.

## MUST (in this order)

1. **Courses (lecturer):**
   - Create, edit and archive own courses: subject, code, title, description, semester, year, price.
   - Only the owner can edit (`IsCourseLecturerAsync`).
   - Admin: manage subjects and see all courses (`/admin/courses`).
2. **Topics:** add, edit, reorder and delete topics in an owned course.
3. **Students:**
   - A course page with topics and materials.
   - Only for students **enrolled with status ACTIVE** (`IsEnrolledAsync`).
4. **Materials:**
   - Upload PDF, notes or slides per topic.
   - Allow-list of file types; size limit; random file names stored **outside** the web root, for example in a Docker volume.
   - Downloads go through an API that checks enrolment.
5. **AI tutor / "Ask My Course":**
   - Answers grounded in the course's materials: extract the text into `material_sections`, search it, and send the relevant parts to the AI.
   - Save the conversation in `ai_conversations` and `ai_messages`.
6. **AI summary and AI practice questions:** generated from a topic's material.
7. **EXTRA: flashcards.** AI or lecturer revision cards per topic.

## Shared AI service (you own it)

Create `Common/Ai/AiService.cs`, which M3 and M4 also use:
- read the key from `config["AI_API_KEY"]`;
- set a timeout;
- strip personal data from prompts;
- validate the output.

The frontend never sees the key.

## Security tests (from the spec)

- A student opens a course they are not enrolled in (change the id in the URL); expect 403.
- A lecturer edits another lecturer's course; expect 403.
- Upload a `.exe`, or a file over the size limit; expect it to be rejected.
- Download a material without being enrolled; expect 403.
- Check that the AI key does not appear in any network response.

## Integration

- **M5** sets `enrollments.status` from `PENDING_PAYMENT` to `ACTIVE` after payment; your access checks already respect it. For one paid month, M5 calls `IMonthAccessService.OpenAsync` (see the course model).
- **M3** builds questions and exams on top of `course_topics`.
- Notify students about new materials with `INotificationService`.
