-- M4 DEV-ONLY sample data. Creates TABLES with the same names and columns as M3's views,
-- so M4 can be built before M3 is ready. Does nothing once the real views exist
-- (M3's 390_views_for_m4.sql drops these tables before creating the views).
-- Demo student in SCI-101: Photosynthesis ~90% STRONG, Electricity ~40% WEAK, Matter ~70% GOOD,
-- 3 released exams (improving), one upcoming exam in 3 days.
DO $$
DECLARE
    v_student integer := (SELECT id FROM users WHERE email = 'student@learnx.local');
    v_course  integer := (SELECT id FROM courses WHERE course_code = 'SCI-101');
BEGIN
    IF to_regclass('v_question_outcomes') IS NOT NULL THEN
        RAISE NOTICE 'M4 sample outcomes skipped: v_question_outcomes already exists.';
        RETURN;
    END IF;
    IF v_student IS NULL OR v_course IS NULL THEN
        RAISE NOTICE 'M4 sample outcomes skipped: demo data missing (start with SEED_DEMO_DATA=true first).';
        RETURN;
    END IF;

    CREATE TABLE v_question_outcomes (student_id integer, course_id integer, topic_id integer, question_id integer,
      exam_id integer, attempt_id integer, result_id integer, language varchar(2), difficulty varchar(6),
      question_type varchar(12), max_marks numeric(5,2), marks_awarded numeric(5,2), is_correct boolean, released_at timestamptz);
    CREATE TABLE v_exam_results (student_id integer, course_id integer, exam_id integer, exam_title varchar(150),
      exam_type varchar(7), score numeric(7,2), total_marks numeric(7,2), percentage numeric(5,2), released_at timestamptz);
    CREATE TABLE v_upcoming_exams (exam_id integer, course_id integer, title varchar(150), exam_type varchar(7),
      starts_at timestamptz, ends_at timestamptz, topic_ids integer[]);

    -- 10 questions per topic per exam; "correct" = how many the student got right.
    INSERT INTO v_question_outcomes
    SELECT v_student, v_course, t.id,
           e.exam_id * 100 + t.order_no * 10 + q,          -- question_id
           e.exam_id, e.exam_id + 1000, e.exam_id + 2000,  -- exam, attempt, result ids (sample only)
           'EN',
           (ARRAY['EASY', 'MEDIUM', 'HARD'])[1 + q % 3],
           CASE WHEN q % 4 = 0 THEN 'SHORT_ANSWER' ELSE 'MCQ' END,
           2.00,
           CASE WHEN q <= s.correct THEN 2.00 ELSE 0 END,
           q <= s.correct,
           e.released_at
    FROM (VALUES (900001, now() - interval '21 days'),
                 (900002, now() - interval '14 days'),
                 (900003, now() - interval '7 days')) AS e(exam_id, released_at)
    JOIN (VALUES ('Photosynthesis', 900001, 8), ('Photosynthesis', 900002, 9), ('Photosynthesis', 900003, 10),
                 ('Electricity',    900001, 2), ('Electricity',    900002, 4), ('Electricity',    900003, 6),
                 ('Matter',         900001, 6), ('Matter',         900002, 7), ('Matter',         900003, 8))
         AS s(topic_name, exam_id, correct) ON s.exam_id = e.exam_id
    JOIN course_topics t ON t.course_id = v_course AND t.name = s.topic_name
    CROSS JOIN generate_series(1, 10) AS q;

    -- Exam results are the sums of the question outcomes above (53%, 67%, 80%).
    INSERT INTO v_exam_results
    SELECT o.student_id, o.course_id, o.exam_id, x.title, x.exam_type,
           sum(o.marks_awarded), sum(o.max_marks),
           round(100 * sum(o.marks_awarded) / sum(o.max_marks), 2),
           max(o.released_at)
    FROM v_question_outcomes o
    JOIN (VALUES (900001, 'Science Quiz 1', 'QUIZ'),
                 (900002, 'Science Quiz 2', 'QUIZ'),
                 (900003, 'Science Midterm', 'MIDTERM')) AS x(exam_id, title, exam_type) ON x.exam_id = o.exam_id
    GROUP BY o.student_id, o.course_id, o.exam_id, x.title, x.exam_type;

    INSERT INTO v_upcoming_exams
    VALUES (900004, v_course, 'Science Term Test', 'FINAL',
            now() + interval '3 days', now() + interval '3 days 1 hour',
            ARRAY(SELECT id FROM course_topics WHERE course_id = v_course ORDER BY order_no));
END $$;