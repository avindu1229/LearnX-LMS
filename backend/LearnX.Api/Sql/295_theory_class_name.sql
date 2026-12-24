-- The main class is now called "Theory class" on every page (owner: M2). Its short word in `kind` stays MAIN.
UPDATE course_packages p SET name = 'Theory class'
WHERE p.kind = 'MAIN' AND p.name = 'Main class'
  AND NOT EXISTS (SELECT 1 FROM course_packages x WHERE x.course_id = p.course_id AND x.name = 'Theory class');
