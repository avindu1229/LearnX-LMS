# M3: Assessment & Examination

**Code:** `backend/LearnX.Api/Modules/Assessment/` · `frontend/src/modules/assessment/` · migrations `300–399`

**You can start right away:** the demo lecturer owns SCI-101 (topics Photosynthesis, Electricity and Matter), and the demo student is enrolled in it.

## Already there

- Starter pages and links: `/student/exams`, `/lecturer/questions`, `/lecturer/exams`, and placeholder dashboard widgets.
- `CourseAccess` for ownership and enrolment checks.
- `INotificationService` for the "exam scheduled" and "result released" notifications.

## MUST (spec section 2, in order)

1. **Question bank:**
   - CRUD with search and filter by course, topic, type and difficulty.
   - Types: MCQ, true/false, short answer, descriptive.
   - Marks, difficulty, and the topic link (M4 needs it).
2. **AI question generation:**
   - Through the shared `AiService` from M2.
   - Validate the output and save it as **DRAFT**.
3. **Question approval:** the lecturer approves, edits or rejects drafts. Only APPROVED questions go into exams.
4. **Exam builder and scheduling:** pick questions; set duration, start and end time, and the number of attempts.
5. **Online exam:**
   - The **server stores the start time and decides the deadline**.
   - Question navigation, autosave, and submit.
   - The answer key is **never** sent to the student's browser.
6. **Marking:**
   - Objective questions are marked automatically on the server.
   - Descriptive answers and handwritten uploads are marked by the lecturer.
7. **Results:**
   - Calculate, then move from draft to verified to **released**, with feedback.
   - Students see only released results.

**EXTRA:** integrity analytics.
- Log attempt events: tab switch, focus lost, resume.
- Show a rule-based summary for the lecturer to review.

**If time:** past papers.

## Do NOT build

Custom AI models, an AI cheating detector, automatic AI essay grading, webcam proctoring, OCR.

## Security tests

- The student changes the attempt id or result id in the URL; expect 403.
- Submit after the deadline, or edit the time in the browser; the server rejects it.
- Look at network responses during the exam; no correct answers appear.
- The student tries to release or change marks; expect 403.
- Another lecturer opens your exam; expect 403.

## Integration

- **M4** needs, for every released result, each question's topic and whether the answer was correct. Keep `topic_id` on questions and store per-question outcomes, for example `attempt_answers(question_id, is_correct, marks_awarded)`.
- **M5:** call `NotifyAsync` when an exam is scheduled and when a result is released.
