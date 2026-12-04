-- Shared core tables (owner: M2). Every module links to these, so agree changes with the team first.
-- All "student_id" / "lecturer_id" columns point to users.id.

CREATE TABLE subjects (
    id           integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name         varchar(100) NOT NULL,
    description  varchar(500)
);
CREATE UNIQUE INDEX subjects_name_key ON subjects (lower(name));

CREATE TABLE courses (
    id             integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    subject_id     integer NOT NULL REFERENCES subjects (id),
    lecturer_id    integer NOT NULL REFERENCES users (id),
    course_code    varchar(20)  NOT NULL,
    title          varchar(150) NOT NULL,
    description    text,
    semester       varchar(20),
    academic_year  varchar(9),
    price_lkr      numeric(10, 2) NOT NULL DEFAULT 0 CHECK (price_lkr >= 0),
    status         varchar(10) NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'PUBLISHED', 'ARCHIVED')),
    created_at     timestamptz NOT NULL DEFAULT now(),
    updated_at     timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX courses_code_key ON courses (lower(course_code));
CREATE INDEX courses_lecturer_idx ON courses (lecturer_id);

CREATE TABLE course_topics (
    id           integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    course_id    integer NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
    name         varchar(150) NOT NULL,
    description  varchar(500),
    order_no     integer NOT NULL DEFAULT 0
);
CREATE INDEX course_topics_course_idx ON course_topics (course_id, order_no);

-- PENDING_PAYMENT: in M5's payment flow. ACTIVE: the student can open the course.
CREATE TABLE enrollments (
    id           integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    student_id   integer NOT NULL REFERENCES users (id),
    course_id    integer NOT NULL REFERENCES courses (id),
    status       varchar(16) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('PENDING_PAYMENT', 'ACTIVE', 'CANCELLED')),
    enrolled_at  timestamptz NOT NULL DEFAULT now(),
    UNIQUE (student_id, course_id)
);
CREATE INDEX enrollments_course_idx ON enrollments (course_id);
