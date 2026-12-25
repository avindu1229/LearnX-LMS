-- DEMO DATA ONLY (owner: M2). Fills the months of Mathematics, so the month cards have something to show.
UPDATE class_months m SET title = x.title
FROM (VALUES ('Algebra', 'Equations and unknowns'), ('Geometry', 'Triangles and circles')) AS x(topic, title)
JOIN course_topics t ON t.name = x.topic JOIN courses c ON c.id = t.course_id AND c.course_code = 'MAT-101'
WHERE m.package_id = t.package_id AND m.period = t.period AND m.title IS NULL;

-- The lessons of a month get a date in that month.
UPDATE course_materials m SET lesson_date = (t.period || '-05')::date + (m.kind = 'VIDEO')::int * 7
FROM course_topics t JOIN courses c ON c.id = t.course_id AND c.course_code = 'MAT-101'
WHERE m.topic_id = t.id AND t.period IS NOT NULL;

-- One paper for each month.
INSERT INTO course_materials (course_id, topic_id, title, description, kind, is_paper, note_text, language, status,
                              text_status, uploaded_by, published_at, lesson_date)
SELECT c.id, t.id, t.name || ' paper 1', 'Ten short questions. Try them before the next class.', 'NOTE', true,
       'Answer all questions. Time: 30 minutes. 1. Write what you know about ' || lower(t.name) || '.',
       'EN', 'PUBLISHED', 'NO_TEXT', c.lecturer_id, now(), (t.period || '-20')::date
FROM course_topics t JOIN courses c ON c.id = t.course_id
WHERE c.course_code = 'MAT-101' AND t.period IS NOT NULL;

-- Next month of the theory class is ready, but still empty.
INSERT INTO class_months (package_id, period, title)
SELECT p.id, to_char(now() + interval '1 month', 'YYYY-MM'), 'Graphs and functions'
FROM course_packages p JOIN courses c ON c.id = p.course_id
WHERE c.course_code = 'MAT-101' AND p.kind = 'MAIN'
ON CONFLICT (package_id, period) DO NOTHING;
