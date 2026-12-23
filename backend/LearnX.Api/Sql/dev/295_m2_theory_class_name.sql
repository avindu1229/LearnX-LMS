-- DEMO DATA ONLY (owner: M2). File 291 in this folder makes the demo classes with the old name.
UPDATE course_packages p SET name = 'Theory class'
WHERE p.kind = 'MAIN' AND p.name = 'Main class'
  AND NOT EXISTS (SELECT 1 FROM course_packages x WHERE x.course_id = p.course_id AND x.name = 'Theory class');
