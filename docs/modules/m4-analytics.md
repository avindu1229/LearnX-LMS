# M4: Adaptive Academic Intelligence

**Code:** `backend/LearnX.Api/Modules/Analytics/` · `frontend/src/modules/analytics/` · migrations `400–499`

**Don't wait for M3.**
- Start with a seed migration or a dev endpoint that inserts fake question outcomes for the demo student, using SCI-101's topics Photosynthesis, Electricity and Matter.
- When M3's tables are ready, switch your queries to read M3's **released** results.

## Already there

- Starter pages and links: `/student/progress` and `/lecturer/insights`.
- Placeholder widgets: "What should I study now?" on the student dashboard, "Class insights" on the lecturer dashboard.

## MUST (spec implementation plan, in order)

1. **Topic and question metadata**, including the language code (Sinhala, Tamil or English).
2. **Read verified question outcomes** from M3, released results only.
3. **Question-level analytics:** correct or wrong per question.
4. **Topic aggregation:** percentage per topic, then the **WEAK / GOOD / STRONG** status using the spec's ranges.
5. **Progress and history:** how each topic changes over time.
6. **Recommendations with priority rules,** for example "Review Electricity", high priority.
7. **"What should I study now?"**: the top recommendation, shown on the student dashboard.
8. **Readiness:** how prepared the student is for the next assessment.
9. **Lecturer insights:** class-wide weak topics for the lecturer's own courses only.

## Rules from the spec

- **M4 never changes marks.** It only reads M3's verified results.
- Calculations happen on the **server**. Never trust a percentage sent by the browser.
- If you use AI (for example a study plan), use the shared `AiService`; send no names or emails; validate the output before saving.

## Security tests

- `GET /api/analytics/students/{otherId}` as a student; expect 403. Students see only their own data, through `User.GetUserId()`.
- A lecturer views insights for a course they don't teach; expect 403.

## Integration

- When a new recommendation is created, call `INotificationService.NotifyAsync(studentId, …)`.
- Replace the placeholder widgets in `modules/analytics/index.tsx` with real ones.
