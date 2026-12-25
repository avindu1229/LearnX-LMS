-- DEMO DATA ONLY (runs when SEED_DEMO_DATA=true). Owner: M4.
-- Makes the SCI-101 class big enough for the analytics pages: 6 more classmates, 15 questions about all five topics,
-- 5 finished exams with RELEASED results over about 10 weeks, and one bigger exam that comes in 6 days.
-- Needs 900_demo_class_activity.sql. Does nothing when that class is missing or when the new classmates already exist.
DO $$
DECLARE
    lec int; course int; hash text; qids int[]; topic_ids int[]; ex int; att int; sid int; right_count int;
    names text[] := ARRAY['Hiruni Bandara', 'Ravindu Senanayake', 'Fathima Rizvi', 'Arjun Selvam', 'Malsha Gunasekara', 'Isuru Weerasinghe'];
    emails text[] := ARRAY['student', 'nimali.demo', 'kasun.demo', 'tharindu.demo', 'sachini.demo', 'dilan.demo',
                           'hiruni.demo', 'ravindu.demo', 'fathima.demo', 'arjun.demo', 'malsha.demo', 'isuru.demo'];
    -- How many of 10 answers a student gets right at the start. Columns: Photosynthesis, Electricity, Matter, Forces, Body.
    skill int[][] := ARRAY[[8, 2, 5, 4, 6], [7, 6, 6, 5, 7], [5, 3, 7, 6, 4], [3, 1, 4, 2, 3], [9, 8, 8, 9, 9], [6, 3, 5, 4, 7],
                           [8, 5, 7, 6, 8], [4, 5, 3, 6, 4], [9, 6, 8, 7, 9], [6, 2, 6, 5, 5], [7, 4, 5, 3, 8], [5, 4, 6, 7, 5]];
    titles text[] := ARRAY['Starter quiz', 'Unit test 1', 'Unit test 2', 'Mid-term paper', 'Weekly quiz', 'Term 1 final paper'];
    kinds text[] := ARRAY['QUIZ', 'QUIZ', 'QUIZ', 'MIDTERM', 'QUIZ', 'FINAL'];
    starts int[] := ARRAY[-75, -60, -47, -34, -4, 6];   -- days from today
BEGIN
    SELECT id INTO lec FROM users WHERE email = 'lecturer@learnx.local';
    SELECT id INTO course FROM courses WHERE course_code = 'SCI-101';
    SELECT password_hash INTO hash FROM users WHERE email = 'nimali.demo@learnx.local';
    SELECT array_agg(t.id ORDER BY x.n) INTO topic_ids
    FROM unnest(ARRAY['Photosynthesis', 'Electricity', 'Matter', 'Forces and motion', 'The human body']) WITH ORDINALITY AS x(name, n)
    JOIN course_topics t ON t.course_id = course AND t.name = x.name;
    IF lec IS NULL OR hash IS NULL OR coalesce(array_length(topic_ids, 1), 0) <> 5
       OR EXISTS (SELECT 1 FROM users WHERE email = 'hiruni.demo@learnx.local') THEN RETURN; END IF;

    -- 1. Six more classmates (same password as the other demo students).
    FOR i IN 1..6 LOOP
        INSERT INTO users (full_name, email, password_hash, role, status, created_at)
        VALUES (names[i], emails[i + 6] || '@learnx.local', hash, 'student', 'ACTIVE', now() - interval '90 days') RETURNING id INTO sid;
        INSERT INTO student_profiles (user_id, student_number, preferred_language)
        VALUES (sid, next_student_number(), CASE WHEN i % 2 = 0 THEN 'SI' ELSE 'EN' END);
        INSERT INTO enrollments (student_id, course_id, status, enrolled_at) VALUES (sid, course, 'ACTIVE', now() - interval '85 days');
    END LOOP;

    -- 2. Fifteen questions: an easy, a medium and a hard one for each topic.
    CREATE TEMP TABLE demo_q ON COMMIT DROP AS SELECT * FROM (VALUES
        (1, 1, 'What do plants need to make their own food?', 'Light, water and carbon dioxide', 'Only soil', 'Only oxygen', 'Salt and light'),
        (1, 2, 'Which gas do leaves release during photosynthesis?', 'Oxygen', 'Nitrogen', 'Methane', 'Carbon dioxide'),
        (1, 3, 'What happens to the rate of photosynthesis when light is very low?', 'It slows down', 'It doubles', 'It never changes', 'It turns into respiration'),
        (2, 1, 'Which material lets electric current flow easily?', 'Copper', 'Rubber', 'Glass', 'Dry wood'),
        (2, 2, 'A 12 V battery drives 2 A through a lamp. What is its resistance?', '6 ohms', '24 ohms', '10 ohms', '14 ohms'),
        (2, 3, 'Two 4 ohm resistors are in parallel. What is the total resistance?', '2 ohms', '8 ohms', '4 ohms', '16 ohms'),
        (3, 1, 'Which state of matter fills its whole container?', 'Gas', 'Solid', 'Liquid', 'Powder'),
        (3, 2, 'What is the change from a gas to a liquid called?', 'Condensation', 'Melting', 'Freezing', 'Sublimation'),
        (3, 3, 'Why does the temperature stay the same while ice melts?', 'The heat breaks bonds between particles', 'No heat goes in', 'The ice loses mass', 'The particles stop'),
        (4, 1, 'What is the unit of force?', 'Newton', 'Joule', 'Pascal', 'Watt'),
        (4, 2, 'A 2 kg ball accelerates at 3 m/s2. What force acts on it?', '6 N', '5 N', '1.5 N', '9 N'),
        (4, 3, 'A car moves at a steady speed. What is true about the forces on it?', 'They are balanced', 'There are none', 'The engine force is bigger', 'Friction is zero'),
        (5, 1, 'Which organ pumps blood around the body?', 'Heart', 'Lungs', 'Liver', 'Kidney'),
        (5, 2, 'Where does gas exchange happen in the lungs?', 'Alveoli', 'Trachea', 'Bronchi', 'Diaphragm'),
        (5, 3, 'Which blood vessel carries oxygen-rich blood from the lungs to the heart?', 'Pulmonary vein', 'Pulmonary artery', 'Vena cava', 'Aorta')
    ) AS v(topic_no, level, text, right_ans, w1, w2, w3);
    WITH added AS (
        INSERT INTO questions (course_id, topic_id, question_type, difficulty, marks, language, question_text, explanation, status, source, created_by, created_at)
        SELECT course, topic_ids[q.topic_no], 'MCQ', (ARRAY['EASY', 'MEDIUM', 'HARD'])[q.level], 2, 'EN', q.text,
               'The correct answer is: ' || q.right_ans || '.', 'APPROVED', 'MANUAL', lec, now() - interval '80 days'
        FROM demo_q q RETURNING id, question_text)
    SELECT array_agg(a.id ORDER BY q.topic_no, q.level) INTO qids FROM added a JOIN demo_q q ON q.text = a.question_text;
    INSERT INTO question_options (question_id, option_text, is_correct, order_no)
    SELECT qids[(q.topic_no - 1) * 3 + q.level], o.text, o.n = 1, o.n
    FROM demo_q q CROSS JOIN LATERAL (VALUES (q.right_ans, 1), (q.w1, 2), (q.w2, 3), (q.w3, 4)) AS o(text, n);

    -- 3. Six exams with all fifteen questions. The last one is still to come.
    FOR e_no IN 1..6 LOOP
        INSERT INTO exams (course_id, title, description, exam_type, duration_minutes, pass_percentage, starts_at, ends_at, status, created_by, created_at)
        VALUES (course, titles[e_no], 'All five topics of the term.', kinds[e_no], 45, 50,
                date_trunc('day', now()) + starts[e_no] * interval '1 day' + interval '3 hours',
                date_trunc('day', now()) + starts[e_no] * interval '1 day' + interval '6 hours', 'SCHEDULED', lec, now() - interval '80 days')
        RETURNING id INTO ex;
        INSERT INTO exam_questions (exam_id, question_id, order_no, marks) SELECT ex, qids[k], k, 2 FROM generate_series(1, 15) k;
        CONTINUE WHEN e_no = 6;

        -- 4. Everybody sits the finished exams. Students get a little better every time, and hard questions are harder.
        FOR i IN 1..12 LOOP
            SELECT id INTO sid FROM users WHERE email = emails[i] || '@learnx.local';
            CONTINUE WHEN sid IS NULL;
            INSERT INTO exam_attempts (exam_id, student_id, attempt_no, started_at, expires_at, submitted_at, status, question_order, option_order)
            SELECT ex, sid, 1, starts_at, starts_at + interval '45 minutes', starts_at + (25 + i) * interval '1 minute', 'SUBMITTED', to_jsonb(qids), '{}'::jsonb
            FROM exams WHERE id = ex RETURNING id INTO att;
            INSERT INTO attempt_answers (attempt_id, question_id, selected_option_id, saved_at, auto_marks, marks_awarded, marked_at)
            SELECT att, qids[k], o.id, now(), CASE WHEN o.is_correct THEN 2 ELSE 0 END, CASE WHEN o.is_correct THEN 2 ELSE 0 END, now()
            FROM generate_series(1, 15) k
            JOIN question_options o ON o.question_id = qids[k] AND o.order_no =
                CASE WHEN (i * 7 + k * 3 + e_no * 5) % 10 < skill[i][(k - 1) / 3 + 1] + e_no / 2 + 1 - (k - 1) % 3 THEN 1 ELSE 2 + (i + k) % 3 END;
            SELECT count(*) FILTER (WHERE marks_awarded > 0) INTO right_count FROM attempt_answers WHERE attempt_id = att;
            INSERT INTO results (attempt_id, score, total_marks, percentage, objective_correct, objective_incorrect, status,
                                 verified_by, verified_at, released_by, released_at)
            SELECT att, right_count * 2, 30, round(right_count * 100 / 15.0, 2), right_count, 15 - right_count, 'RELEASED',
                   lec, ends_at + interval '1 day', lec, ends_at + interval '1 day' FROM exams WHERE id = ex;
        END LOOP;
    END LOOP;
END $$;
