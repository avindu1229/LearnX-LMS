-- The packages of a course (owner: M2): main class, revision, paper class. One course can offer many.
CREATE TABLE course_packages (
    id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    course_id   integer      NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
    kind        varchar(10)  NOT NULL CHECK (kind IN ('MAIN', 'REVISION', 'PAPER', 'OTHER')),
    name        varchar(100) NOT NULL,
    created_at  timestamptz  NOT NULL DEFAULT now(),
    UNIQUE (course_id, name),
    UNIQUE (id, course_id)   -- lets other tables check that a package really belongs to the course
);

-- Every course that exists now gets its main class.
INSERT INTO course_packages (course_id, kind, name) SELECT id, 'MAIN', 'Main class' FROM courses;

-- A topic can belong to one month of one package, for example December 2026 of the main class.
-- Without a month, the topic is open to every student of the course.
ALTER TABLE course_topics
    ADD COLUMN package_id integer,
    ADD COLUMN period     char(7) CHECK (period ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),   -- 'YYYY-MM'
    ADD CONSTRAINT course_topics_month_complete CHECK ((package_id IS NULL) = (period IS NULL)),
    ADD CONSTRAINT course_topics_package_fk
        FOREIGN KEY (package_id, course_id) REFERENCES course_packages (id, course_id);
CREATE INDEX course_topics_package_idx ON course_topics (package_id, period);
