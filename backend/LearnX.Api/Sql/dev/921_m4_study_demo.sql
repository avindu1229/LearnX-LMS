-- DEMO DATA ONLY (runs when SEED_DEMO_DATA=true). Owner: M4.
-- 1. Practice sets of the last two weeks for the SCI-101 class (used by exam readiness and student insights).
-- 2. A 7-day study plan for the demo student that is already on day 3.

-- 1. Four practice sets of five questions for each demo student.
WITH class AS (
    SELECT u.id, row_number() OVER (ORDER BY u.id) AS n, c.id AS course_id
    FROM users u JOIN enrollments e ON e.student_id = u.id AND e.status = 'ACTIVE'
    JOIN courses c ON c.id = e.course_id AND c.course_code = 'SCI-101'
    WHERE u.email = 'student@learnx.local' OR u.email LIKE '%.demo@learnx.local'),
sets AS (
    INSERT INTO practice_sets (student_id, course_id, topic_id, question_type, difficulty, language, total, score, checked_at, created_at)
    SELECT class.id, class.course_id, t.id, 'TRUE_FALSE', 'EASY', 'EN', 5, 2 + (class.n + s) % 3,
           now() - (13 - s * 3) * interval '1 day', now() - (13 - s * 3) * interval '1 day'
    FROM class CROSS JOIN generate_series(1, 4) AS s
    JOIN course_topics t ON t.course_id = class.course_id
     AND t.name = (ARRAY['Matter', 'Electricity', 'Forces and motion', 'Electricity'])[s]
    RETURNING id, score)
INSERT INTO practice_questions (set_id, order_no, question_type, question_text, correct_answer, explanation, student_answer, is_correct)
SELECT sets.id, q.n, 'TRUE_FALSE', q.text, q.answer, 'Check the topic notes if this was not clear.',
       CASE WHEN q.n <= sets.score THEN q.answer WHEN q.answer = 'TRUE' THEN 'FALSE' ELSE 'TRUE' END, q.n <= sets.score
FROM sets CROSS JOIN (VALUES
    (1, 'Science ideas are tested with experiments.', 'TRUE'),
    (2, 'Force is measured in newtons.', 'TRUE'),
    (3, 'Current is measured in volts.', 'FALSE'),
    (4, 'Particles in a gas are packed close together.', 'FALSE'),
    (5, 'Friction slows moving objects down.', 'TRUE')) AS q(n, text, answer);

-- 2. The study plan. Skipped when the student already has one.
WITH me AS (
    SELECT u.id, c.id AS course_id, x.id AS exam_id
    FROM users u JOIN courses c ON c.course_code = 'SCI-101'
    JOIN exams x ON x.course_id = c.id AND x.title = 'Term 1 final paper'
    WHERE u.email = 'student@learnx.local'
      AND NOT EXISTS (SELECT 1 FROM study_plans p WHERE p.student_id = u.id AND p.status = 'ACTIVE')),
plan AS (
    INSERT INTO study_plans (student_id, course_id, exam_id, start_date, end_date, minutes_per_day, summary)
    SELECT id, course_id, exam_id, current_date - 2, current_date + 4, 60,
           'Plan for "Term 1 final paper", 60 minutes a day. Most time goes to your weak topics.' FROM me
    RETURNING id, course_id)
INSERT INTO study_plan_items (plan_id, item_date, topic_id, activity, activity_type, duration_minutes, priority, status, link, done_at)
SELECT plan.id, current_date + x.day, t.id, x.activity, x.kind, x.minutes, x.priority, x.status,
       CASE x.kind WHEN 'REVISE' THEN '/courses/' || plan.course_id WHEN 'FLASHCARDS' THEN '/flashcards'
                   ELSE '/practice?course=' || plan.course_id || coalesce('&topic=' || t.id, '') END,
       CASE WHEN x.status = 'DONE' THEN now() + x.day * interval '1 day' END
FROM plan CROSS JOIN (VALUES
    (-2, 1, 'Electricity', 'Read the Electricity notes and write down the three key formulas', 'REVISE', 30, 'HIGH', 'DONE'),
    (-2, 2, 'Electricity', 'Practise Electricity: 5 easy questions', 'PRACTICE', 30, 'HIGH', 'DONE'),
    (-1, 1, 'Forces and motion', 'Revise Newton''s three laws with one example each', 'REVISE', 30, 'MEDIUM', 'DONE'),
    (-1, 2, 'Forces and motion', 'Practise Forces and motion: 5 medium questions', 'PRACTICE', 30, 'MEDIUM', 'DONE'),
    (0, 1, 'Electricity', 'Series and parallel circuits: draw both and compare', 'REVISE', 25, 'HIGH', 'DONE'),
    (0, 2, 'Electricity', 'Practise Electricity: 10 easy questions', 'PRACTICE', 20, 'HIGH', 'TODO'),
    (0, 3, 'Electricity', 'Review the Electricity flashcards', 'FLASHCARDS', 15, 'MEDIUM', 'TODO'),
    (1, 1, 'Matter', 'Revise changes of state and the heating curve', 'REVISE', 30, 'MEDIUM', 'TODO'),
    (1, 2, 'Matter', 'Practise Matter: 5 medium questions', 'PRACTICE', 30, 'MEDIUM', 'TODO'),
    (2, 1, 'The human body', 'Follow one drop of blood through the heart and lungs', 'REVISE', 30, 'MEDIUM', 'TODO'),
    (2, 2, 'Electricity', 'Electricity again: 5 medium questions', 'PRACTICE', 30, 'HIGH', 'TODO'),
    (3, 1, 'Photosynthesis', 'Light day: review the Photosynthesis flashcards', 'FLASHCARDS', 20, 'LOW', 'TODO'),
    (4, 1, NULL, 'Mock exam: answer past questions under time, then check your mistakes', 'MOCK_EXAM', 60, 'HIGH', 'TODO')
) AS x(day, n, topic, activity, kind, minutes, priority, status)
LEFT JOIN course_topics t ON t.course_id = plan.course_id AND t.name = x.topic
ORDER BY x.day, x.n;
