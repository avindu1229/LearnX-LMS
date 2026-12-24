-- Removes the demo data (demo lecturer, demo students, their courses) and keeps everything real.
--
-- Before you run it: 1) make a backup, 2) set SEED_DEMO_DATA=false in .env, or the demo data comes back.
-- Run: docker compose exec -T db psql -U learnx -d learnx -v ON_ERROR_STOP=1 < tools/remove-demo-data.sql
--
-- Everything happens in one transaction. If one step fails, nothing is deleted.
-- It fails on purpose when a payment belongs to a demo course or a demo student: look at that by hand first.
BEGIN;

-- 1. Who and what is demo? Admins always stay, also when their email ends in @learnx.local.
CREATE TEMP TABLE demo_users ON COMMIT DROP AS
SELECT id FROM users WHERE email LIKE '%@learnx.local' AND role IN ('student', 'lecturer');

CREATE TEMP TABLE demo_courses ON COMMIT DROP AS
SELECT id, subject_id FROM courses WHERE lecturer_id IN (SELECT id FROM demo_users);

CREATE TEMP TABLE demo_exams ON COMMIT DROP AS
SELECT id FROM exams WHERE course_id IN (SELECT id FROM demo_courses);

-- 2. Exams: results first, then attempts, exams and questions.
CREATE TEMP TABLE demo_attempts ON COMMIT DROP AS
SELECT id FROM exam_attempts
WHERE exam_id IN (SELECT id FROM demo_exams) OR student_id IN (SELECT id FROM demo_users);

DELETE FROM results WHERE attempt_id IN (SELECT id FROM demo_attempts);
DELETE FROM exam_attempts WHERE id IN (SELECT id FROM demo_attempts);
DELETE FROM exams WHERE id IN (SELECT id FROM demo_exams);
DELETE FROM questions WHERE course_id IN (SELECT id FROM demo_courses);

-- 3. Points, plans, AI chats and announcements of the demo courses.
DELETE FROM point_transactions WHERE course_id IN (SELECT id FROM demo_courses);
DELETE FROM recommendations WHERE course_id IN (SELECT id FROM demo_courses);
DELETE FROM study_plans WHERE course_id IN (SELECT id FROM demo_courses);
DELETE FROM practice_sets WHERE course_id IN (SELECT id FROM demo_courses);
DELETE FROM ai_conversations WHERE course_id IN (SELECT id FROM demo_courses);
DELETE FROM announcements
WHERE course_id IN (SELECT id FROM demo_courses) OR author_id IN (SELECT id FROM demo_users);
DELETE FROM flashcard_sets
WHERE course_id IN (SELECT id FROM demo_courses) OR owner_id IN (SELECT id FROM demo_users);

-- 4. Who is in a demo course, what is in a cart, and the prices.
DELETE FROM month_access
WHERE student_id IN (SELECT id FROM demo_users)
   OR package_id IN (SELECT id FROM course_packages WHERE course_id IN (SELECT id FROM demo_courses));
DELETE FROM enrollments
WHERE course_id IN (SELECT id FROM demo_courses) OR student_id IN (SELECT id FROM demo_users);
DELETE FROM cart_items
WHERE course_pricing_id IN (SELECT id FROM course_pricing WHERE course_id IN (SELECT id FROM demo_courses));
DELETE FROM course_pricing WHERE course_id IN (SELECT id FROM demo_courses);

-- 5. Lessons, then the courses (topics, classes, months and live classes go with them).
DELETE FROM course_materials WHERE course_id IN (SELECT id FROM demo_courses);
DELETE FROM courses WHERE id IN (SELECT id FROM demo_courses);

-- 6. The demo subjects, but only when no other course uses them.
DELETE FROM subjects s
WHERE s.id IN (SELECT subject_id FROM demo_courses)
  AND NOT EXISTS (SELECT 1 FROM courses c WHERE c.subject_id = s.id);

-- 7. The demo people (their profile, badges, streaks and notifications go with them).
DELETE FROM users WHERE id IN (SELECT id FROM demo_users);

COMMIT;

-- What is left.
SELECT id, role, full_name FROM users ORDER BY id;
SELECT id, title, status FROM courses ORDER BY id;
SELECT id, name FROM subjects ORDER BY id;
