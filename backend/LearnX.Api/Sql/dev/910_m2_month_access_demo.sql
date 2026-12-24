-- DEMO DATA ONLY (owner: M2). Nimali has only last month of Mathematics, so one topic is open and one is locked.
-- Sign in as nimali.demo@learnx.local with the demo password to see it.
INSERT INTO enrollments (student_id, course_id, status, source, full_access)
SELECT u.id, c.id, 'ACTIVE', 'SEED', false FROM users u CROSS JOIN courses c
WHERE u.email = 'nimali.demo@learnx.local' AND c.course_code = 'MAT-101'
ON CONFLICT (student_id, course_id) DO NOTHING;

INSERT INTO month_access (student_id, package_id, period, source)
SELECT u.id, t.package_id, t.period, 'SEED'
FROM users u, course_topics t JOIN courses c ON c.id = t.course_id
WHERE u.email = 'nimali.demo@learnx.local' AND c.course_code = 'MAT-101' AND t.name = 'Algebra'
  AND t.package_id IS NOT NULL
ON CONFLICT (student_id, package_id, period) DO NOTHING;
