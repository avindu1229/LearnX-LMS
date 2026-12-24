-- DEMO DATA ONLY (owner: M2). One recording and two live classes for Mathematics. The links are examples.
INSERT INTO course_materials (course_id, topic_id, title, description, kind, url, language, status, text_status,
                              uploaded_by, published_at)
SELECT c.id, t.id, 'Recording: Algebra class', 'The recorded class about simple equations.', 'VIDEO',
       'https://example.com/algebra-recording', 'EN', 'PUBLISHED', 'NO_TEXT', c.lecturer_id, now()
FROM courses c JOIN course_topics t ON t.course_id = c.id AND t.name = 'Algebra'
WHERE c.course_code = 'MAT-101';

-- One class for every student, and one only for students who have the month of the main class.
INSERT INTO live_classes (course_id, title, starts_at, minutes, join_link)
SELECT id, 'Questions and answers', date_trunc('hour', now()) + interval '2 days', 60, 'https://example.com/zoom-questions'
FROM courses WHERE course_code = 'MAT-101';

INSERT INTO live_classes (course_id, package_id, period, title, starts_at, minutes, join_link)
SELECT c.id, p.id, to_char((date_trunc('hour', now()) + interval '3 days') AT TIME ZONE 'Asia/Colombo', 'YYYY-MM'),
       'Geometry live class', date_trunc('hour', now()) + interval '3 days', 120, 'https://example.com/zoom-geometry'
FROM courses c JOIN course_packages p ON p.course_id = c.id AND p.kind = 'MAIN'
WHERE c.course_code = 'MAT-101';
