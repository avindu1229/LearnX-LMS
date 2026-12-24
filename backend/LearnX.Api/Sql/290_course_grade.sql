-- The school grade of a course, for example 10 (owner: M2). Empty means the course is for every grade.
ALTER TABLE courses ADD COLUMN grade smallint CHECK (grade BETWEEN 1 AND 13);

-- Older courses often have the grade in the title, like "Grade 10 Science". Copy it from there.
UPDATE courses SET grade = substring(title FROM '(?i)grade (1[0-3]|[1-9])\y')::smallint;
