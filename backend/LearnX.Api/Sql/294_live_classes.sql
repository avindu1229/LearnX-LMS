-- Online classes with a Zoom link (owner: M2). A live class belongs to one month of one package, like a topic.
-- Without a package, every student of the course can join.
CREATE TABLE live_classes (
    id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    course_id   integer      NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
    package_id  integer,
    period      char(7) CHECK (period ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),   -- the month of starts_at, 'YYYY-MM'
    title       varchar(150) NOT NULL,
    starts_at   timestamptz  NOT NULL,
    minutes     integer      NOT NULL CHECK (minutes BETWEEN 15 AND 480),
    join_link   varchar(500) NOT NULL CHECK (join_link LIKE 'https://%'),
    created_at  timestamptz  NOT NULL DEFAULT now(),
    CONSTRAINT live_classes_month_complete CHECK ((package_id IS NULL) = (period IS NULL)),
    CONSTRAINT live_classes_package_fk
        FOREIGN KEY (package_id, course_id) REFERENCES course_packages (id, course_id)
);
CREATE INDEX live_classes_course_idx ON live_classes (course_id, starts_at);

-- The one rule for "can this student open this month?". Topics and live classes both use it.
CREATE FUNCTION can_open_month(the_student integer, the_course integer, the_package integer, the_period text)
RETURNS boolean LANGUAGE sql STABLE AS $$
    SELECT EXISTS (
        SELECT 1 FROM enrollments e
        WHERE e.course_id = the_course AND e.student_id = the_student AND e.status = 'ACTIVE'
          AND (e.full_access
               OR the_package IS NULL
               OR EXISTS (SELECT 1 FROM month_access a WHERE a.student_id = the_student
                            AND a.package_id = the_package AND a.period = the_period)))
$$;

-- Same answer as before, now through the rule above.
CREATE OR REPLACE FUNCTION can_open_topic(the_student integer, the_topic integer)
RETURNS boolean LANGUAGE sql STABLE AS $$
    SELECT EXISTS (
        SELECT 1 FROM course_topics t
        WHERE t.id = the_topic AND can_open_month(the_student, t.course_id, t.package_id, t.period))
$$;
