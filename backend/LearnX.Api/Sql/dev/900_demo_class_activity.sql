-- DEMO DATA ONLY (runs when SEED_DEMO_DATA=true). Owner: group lead.
-- Gives the demo course SCI-101 a realistic class so every dashboard, chart and analytics page has real rows to show:
--   5 classmates (password Demo12345, same as the demo student), 9 approved questions, 2 finished exams with RELEASED
--   results, 1 upcoming exam, ~11 weeks of learning activity (XP, learning days, streaks, badges), an announcement,
--   some notifications and reading progress for the demo student.
-- Safe to run once: does nothing if the demo accounts or course are missing, or if the classmates already exist.
DO $$
DECLARE
    lec int; course int; me int; hash text;
    names text[] := ARRAY['Nimali Silva', 'Kasun Perera', 'Tharindu Jayasinghe', 'Sachini Fernando', 'Dilan Wickramasinghe'];
    students int[]; sid int; i int; k int; d int; n int;
    -- chance (out of 10) that a student answers a topic correctly: rows = students (demo first), cols = topics 1..3
    skill int[][] := ARRAY[[9, 3, 6], [8, 7, 7], [6, 5, 9], [4, 3, 5], [9, 9, 8], [7, 4, 6]];
    topics int[]; qids int[] := '{}'; qid int; t int; q record;
    exams int[] := '{}'; ex int; e_no int; att int; score numeric; correct_count int; opt int;
    today date := (now() AT TIME ZONE 'Asia/Colombo')::date;
    dday date; acts text[] := ARRAY['LESSON_COMPLETED', 'PRACTICE_COMPLETED', 'FLASHCARDS_REVIEWED']; pts int[] := ARRAY[5, 10, 5];
    cur int; best int; prev date;
BEGIN
    SELECT id INTO lec FROM users WHERE email = 'lecturer@learnx.local';
    SELECT id INTO me FROM users WHERE email = 'student@learnx.local';
    SELECT id INTO course FROM courses WHERE course_code = 'SCI-101';
    IF lec IS NULL OR me IS NULL OR course IS NULL OR EXISTS (SELECT 1 FROM users WHERE email = 'nimali.demo@learnx.local') THEN RETURN; END IF;
    SELECT password_hash INTO hash FROM users WHERE id = me;

    -- 1. Classmates, all enrolled in SCI-101 (the demo student is enrolled by DevSeeder).
    students := ARRAY[me];
    FOR i IN 1..array_length(names, 1) LOOP
        INSERT INTO users (full_name, email, password_hash, role, status, created_at)
        VALUES (names[i], lower(split_part(names[i], ' ', 1)) || '.demo@learnx.local', hash, 'student', 'ACTIVE', now() - (40 + i) * interval '1 day')
        RETURNING id INTO sid;
        INSERT INTO student_profiles (user_id, student_number, preferred_language) VALUES (sid, next_student_number(), CASE WHEN i % 2 = 0 THEN 'SI' ELSE 'EN' END);
        INSERT INTO enrollments (student_id, course_id, status, enrolled_at) VALUES (sid, course, 'ACTIVE', now() - (30 + i) * interval '1 day')
        ON CONFLICT (student_id, course_id) DO NOTHING;
        students := students || sid;
    END LOOP;
    INSERT INTO enrollments (student_id, course_id, status) VALUES (me, course, 'ACTIVE') ON CONFLICT (student_id, course_id) DO NOTHING;

    -- 2. Nine approved multiple-choice questions, three per topic.
    SELECT array_agg(id ORDER BY order_no, id) INTO topics FROM course_topics WHERE course_id = course;
    IF topics IS NULL OR array_length(topics, 1) < 3 THEN RETURN; END IF;
    FOR q IN SELECT * FROM (VALUES
        (1, 'Which gas do plants take in for photosynthesis?', 'Carbon dioxide', 'Oxygen', 'Nitrogen', 'Hydrogen'),
        (1, 'Where in the cell does photosynthesis happen?', 'Chloroplast', 'Nucleus', 'Mitochondrion', 'Cell wall'),
        (1, 'Which pigment absorbs light for photosynthesis?', 'Chlorophyll', 'Haemoglobin', 'Melanin', 'Keratin'),
        (2, 'What is the unit of electric current?', 'Ampere', 'Volt', 'Ohm', 'Watt'),
        (2, 'Ohm''s law says V equals…', 'I x R', 'I / R', 'R / I', 'I + R'),
        (2, 'In a series circuit, which is the same everywhere?', 'Current', 'Voltage', 'Resistance', 'Power'),
        (3, 'Which state of matter has a fixed shape?', 'Solid', 'Liquid', 'Gas', 'Plasma'),
        (3, 'What happens to particles when a solid is heated?', 'They vibrate faster', 'They stop moving', 'They get smaller', 'They disappear'),
        (3, 'Water boiling into steam is a change from…', 'Liquid to gas', 'Solid to liquid', 'Gas to liquid', 'Solid to gas')
    ) AS v(topic_no, text, right_ans, w1, w2, w3) LOOP
        INSERT INTO questions (course_id, topic_id, question_type, difficulty, marks, language, question_text, explanation, status, source, created_by, created_at)
        VALUES (course, topics[q.topic_no], 'MCQ', CASE WHEN array_length(qids, 1) % 3 = 2 THEN 'HARD' ELSE 'MEDIUM' END, 2, 'EN', q.text,
                'The correct answer is: ' || q.right_ans || '.', 'APPROVED', 'MANUAL', lec, now() - interval '35 days')
        RETURNING id INTO qid;
        INSERT INTO question_options (question_id, option_text, is_correct, order_no) VALUES
            (qid, q.right_ans, true, 1), (qid, q.w1, false, 2), (qid, q.w2, false, 3), (qid, q.w3, false, 4);
        qids := qids || qid;
    END LOOP;

    -- 3. Two finished exams (results released) and one upcoming exam, all using the nine questions.
    FOR e_no IN 1..3 LOOP
        INSERT INTO exams (course_id, title, description, exam_type, duration_minutes, pass_percentage, starts_at, ends_at, status, created_by, created_at)
        VALUES (course,
                (ARRAY['Quiz 1: Plants and energy', 'Monthly test: November', 'Term test 1'])[e_no],
                'Covers photosynthesis, electricity and matter.',
                (ARRAY['QUIZ', 'MIDTERM', 'MIDTERM'])[e_no], 30, 50,
                (ARRAY[now() - interval '24 days', now() - interval '9 days', date_trunc('day', now()) + interval '2 days 4 hours'])[e_no],
                (ARRAY[now() - interval '23 days', now() - interval '8 days', date_trunc('day', now()) + interval '2 days 7 hours'])[e_no],
                'SCHEDULED', lec, now() - interval '30 days')
        RETURNING id INTO ex;
        INSERT INTO exam_questions (exam_id, question_id, order_no, marks) SELECT ex, qids[j], j, 2 FROM generate_series(1, 9) j;
        exams := exams || ex;
    END LOOP;

    FOR e_no IN 1..2 LOOP
        ex := exams[e_no];
        FOR i IN 1..array_length(students, 1) LOOP
            sid := students[i];
            INSERT INTO exam_attempts (exam_id, student_id, attempt_no, started_at, expires_at, submitted_at, status, question_order, option_order)
            SELECT ex, sid, 1, e.starts_at + i * interval '3 minutes', e.starts_at + i * interval '3 minutes' + interval '30 minutes',
                   e.starts_at + i * interval '3 minutes' + interval '22 minutes', 'SUBMITTED', to_jsonb(qids), '{}'::jsonb
            FROM exams e WHERE e.id = ex
            RETURNING id INTO att;
            score := 0; correct_count := 0;
            FOR k IN 1..9 LOOP
                t := (k - 1) / 3 + 1;
                -- deterministic "random": right when the pattern falls under the student's skill for that topic (+1 on the second exam)
                IF ((i * 7 + k * 3 + e_no * 5) % 10) < LEAST(10, skill[i][t] + e_no - 1) THEN
                    SELECT id INTO opt FROM question_options WHERE question_id = qids[k] AND is_correct;
                    score := score + 2; correct_count := correct_count + 1;
                ELSE
                    SELECT id INTO opt FROM question_options WHERE question_id = qids[k] AND NOT is_correct ORDER BY order_no LIMIT 1;
                END IF;
                INSERT INTO attempt_answers (attempt_id, question_id, selected_option_id, saved_at, auto_marks, marks_awarded, marked_at)
                VALUES (att, qids[k], opt, now(), CASE WHEN opt IN (SELECT id FROM question_options WHERE is_correct) THEN 2 ELSE 0 END,
                        CASE WHEN opt IN (SELECT id FROM question_options WHERE is_correct) THEN 2 ELSE 0 END, now());
            END LOOP;
            INSERT INTO results (attempt_id, score, total_marks, percentage, objective_correct, objective_incorrect, status,
                                 verified_by, verified_at, released_by, released_at)
            SELECT att, score, 18, round(score * 100 / 18, 2), correct_count, 9 - correct_count, 'RELEASED', lec, e.ends_at + interval '1 day', lec, e.ends_at + interval '1 day'
            FROM exams e WHERE e.id = ex;
            INSERT INTO point_transactions (student_id, activity, source_type, source_id, course_id, points, description, created_at)
            VALUES (sid, 'EXAM_SUBMITTED', 'EXAM_ATTEMPT', att, course, 15, 'Finished an exam', now() - (CASE e_no WHEN 1 THEN 24 ELSE 9 END) * interval '1 day');
        END LOOP;
    END LOOP;

    -- 4. About 11 weeks of learning: XP rows and learning days. The demo student learned every day for the last 6 days.
    FOR i IN 1..array_length(students, 1) LOOP
        sid := students[i];
        FOR d IN 0..76 LOOP
            dday := today - d;
            CONTINUE WHEN NOT ((i = 1 AND d BETWEEN 0 AND 5) OR ((d * (i + 2) + i * 3) % 7) < (3 + i % 3));
            n := 1 + (d + i) % 3;
            FOR k IN 1..n LOOP
                INSERT INTO point_transactions (student_id, activity, source_type, source_id, course_id, points, description, created_at)
                VALUES (sid, acts[k], 'DEMO', d * 10 + k, course, pts[k],
                        (ARRAY['Finished a lesson', 'Finished a practice set', 'Reviewed flashcards'])[k],
                        (dday + time '17:00' + k * interval '20 minutes') AT TIME ZONE 'Asia/Colombo')
                ON CONFLICT DO NOTHING;
            END LOOP;
            INSERT INTO learning_days (student_id, day, activities) VALUES (sid, dday, n)
            ON CONFLICT (student_id, day) DO UPDATE SET activities = learning_days.activities + EXCLUDED.activities;
        END LOOP;

        -- streaks from the learning days
        cur := 0; best := 0; prev := NULL;
        FOR dday IN SELECT ld.day FROM learning_days ld WHERE ld.student_id = sid ORDER BY ld.day LOOP
            cur := CASE WHEN prev = dday - 1 THEN cur + 1 ELSE 1 END;
            best := GREATEST(best, cur); prev := dday;
        END LOOP;
        INSERT INTO streaks (student_id, current_streak, longest_streak, last_activity_date)
        VALUES (sid, CASE WHEN prev >= today - 1 THEN cur ELSE 0 END, best, prev)
        ON CONFLICT (student_id) DO UPDATE SET current_streak = EXCLUDED.current_streak, longest_streak = EXCLUDED.longest_streak, last_activity_date = EXCLUDED.last_activity_date;

        INSERT INTO student_badges (student_id, badge_id, earned_at)
        SELECT sid, b.id, now() - interval '60 days' FROM badges b WHERE b.code = 'FIRST_STEP' ON CONFLICT DO NOTHING;
        IF best >= 7 THEN
            INSERT INTO student_badges (student_id, badge_id, earned_at)
            SELECT sid, b.id, now() - interval '10 days' FROM badges b WHERE b.code = 'SEVEN_DAY_LEARNER' ON CONFLICT DO NOTHING;
        END IF;
    END LOOP;

    -- 5. Reading progress for the demo student (Continue learning card).
    INSERT INTO material_progress (student_id, material_id, last_opened_at, completed_at)
    SELECT me, m.id, now() - (row_number() OVER (ORDER BY m.id)) * interval '5 hours', CASE WHEN m.language = 'SI' THEN NULL ELSE now() - interval '1 day' END
    FROM course_materials m WHERE m.course_id = course AND m.status = 'PUBLISHED'
    ON CONFLICT DO NOTHING;
    UPDATE material_progress SET completed_at = NULL
    WHERE student_id = me AND material_id = (SELECT min(id) FROM course_materials WHERE course_id = course AND title LIKE 'Electricity%');

    -- 6. An announcement and a few notifications.
    INSERT INTO announcements (course_id, author_id, title, content, priority, published_at)
    VALUES (course, lec, 'Term test 1 is in two days',
            'Term test 1 covers photosynthesis, electricity and matter. Revise Ohm''s law and series circuits; many of you lost marks there last time. Good luck!',
            'IMPORTANT', now() - interval '3 hours');
    INSERT INTO notifications (user_id, category, title, message, link, reference_type, reference_id, is_read, created_at) VALUES
        (me, 'ANNOUNCEMENT', 'Term test 1 is in two days', 'Grade 10 Science: revise Ohm''s law and series circuits.', '/announcements', 'ANNOUNCEMENT', NULL, false, now() - interval '3 hours'),
        (me, 'EXAM', 'New exam: Term test 1', 'Grade 10 Science · starts in 2 days.', '/student/exams', 'EXAM', exams[3], false, now() - interval '1 day'),
        (me, 'RESULT', 'Your result is ready', 'Monthly test: November', '/student/results', 'EXAM', exams[2], true, now() - interval '7 days'),
        (me, 'ACHIEVEMENT', 'New badge: Seven-Day Learner', 'You learned 7 days in a row. +30 XP', '/student/achievements', 'BADGE', NULL, true, now() - interval '10 days');
END $$;
