-- Which months a student can open (owner: M2). There is no end date: an opened month never expires.
CREATE TABLE month_access (
    id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    student_id  integer     NOT NULL REFERENCES users (id),
    package_id  integer     NOT NULL REFERENCES course_packages (id),
    period      char(7)     NOT NULL CHECK (period ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),   -- 'YYYY-MM'
    source      varchar(10) NOT NULL CHECK (source IN ('ADMIN', 'PAYMENT', 'SEED')),
    opened_at   timestamptz NOT NULL DEFAULT now(),
    UNIQUE (student_id, package_id, period)
);
CREATE INDEX month_access_package_idx ON month_access (package_id, period);

-- true: the student can open the whole course. Everybody who is in a course today keeps it.
-- false: only the months in month_access.
ALTER TABLE enrollments ADD COLUMN full_access boolean NOT NULL DEFAULT true;

-- The one rule for "can this student open this topic?". Every page and every AI feature uses it.
CREATE FUNCTION can_open_topic(the_student integer, the_topic integer) RETURNS boolean LANGUAGE sql STABLE AS $$
    SELECT EXISTS (
        SELECT 1 FROM course_topics t
        JOIN enrollments e ON e.course_id = t.course_id AND e.student_id = the_student AND e.status = 'ACTIVE'
        WHERE t.id = the_topic
          AND (e.full_access
               OR t.package_id IS NULL
               OR EXISTS (SELECT 1 FROM month_access a WHERE a.student_id = the_student
                            AND a.package_id = t.package_id AND a.period = t.period)))
$$;
