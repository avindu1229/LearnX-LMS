-- DEMO DATA ONLY (owner: M2). Main classes for the demo courses, and months for the demo topics.
INSERT INTO course_packages (course_id, kind, name)
SELECT id, 'MAIN', 'Main class' FROM courses ON CONFLICT (course_id, name) DO NOTHING;

INSERT INTO course_packages (course_id, kind, name)
SELECT id, 'REVISION', 'Revision class' FROM courses WHERE course_code = 'MAT-101'
ON CONFLICT (course_id, name) DO NOTHING;

-- Mathematics: Algebra was last month, Geometry is this month.
UPDATE course_topics t
SET package_id = p.id,
    period = to_char(now() - (CASE WHEN t.name = 'Algebra' THEN 1 ELSE 0 END) * interval '1 month', 'YYYY-MM')
FROM course_packages p JOIN courses c ON c.id = p.course_id
WHERE t.course_id = c.id AND c.course_code = 'MAT-101' AND p.kind = 'MAIN'
  AND t.name IN ('Algebra', 'Geometry') AND t.package_id IS NULL;
