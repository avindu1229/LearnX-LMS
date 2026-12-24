-- Module 3 views for Module 4 analytics (API_CONTRACT.md §4.3). Only RELEASED results are visible through them.
-- First remove M4's dev-only stand-in tables (they exist only on dev databases).
DROP TABLE IF EXISTS v_question_outcomes, v_exam_results, v_upcoming_exams;

CREATE VIEW v_question_outcomes AS
SELECT a.student_id,
       e.course_id,
       q.topic_id,
       q.id                               AS question_id,
       e.id                               AS exam_id,
       a.id                               AS attempt_id,
       r.id                               AS result_id,
       q.language,
       q.difficulty,
       q.question_type,
       eq.marks                           AS max_marks,
       COALESCE(aa.marks_awarded, 0)      AS marks_awarded,
       CASE WHEN q.question_type IN ('MCQ', 'TRUE_FALSE', 'FILL_BLANK')
            THEN COALESCE(aa.marks_awarded, 0) >= eq.marks
            ELSE COALESCE(aa.marks_awarded, 0) >= eq.marks * 0.5
       END                                AS is_correct,
       r.released_at
FROM results r
JOIN exam_attempts a    ON a.id = r.attempt_id
JOIN exams e            ON e.id = a.exam_id
JOIN attempt_answers aa ON aa.attempt_id = a.id
JOIN questions q        ON q.id = aa.question_id
JOIN exam_questions eq  ON eq.exam_id = e.id AND eq.question_id = q.id
WHERE r.status = 'RELEASED';

CREATE VIEW v_exam_results AS
SELECT a.student_id, e.course_id, e.id AS exam_id, e.title AS exam_title, e.exam_type,
       r.score, r.total_marks, r.percentage, r.released_at
FROM results r
JOIN exam_attempts a ON a.id = r.attempt_id
JOIN exams e         ON e.id = a.exam_id
WHERE r.status = 'RELEASED';

CREATE VIEW v_upcoming_exams AS
SELECT e.id AS exam_id, e.course_id, e.title, e.exam_type, e.starts_at, e.ends_at,
       COALESCE((SELECT array_agg(DISTINCT q.topic_id)
                 FROM exam_questions eq JOIN questions q ON q.id = eq.question_id
                 WHERE eq.exam_id = e.id), '{}')::integer[] AS topic_ids
FROM exams e
WHERE e.status = 'SCHEDULED' AND e.ends_at > now();
