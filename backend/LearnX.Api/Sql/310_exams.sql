-- Module 3: exams and the questions in them (owner: M3). Exam phase (UPCOMING/OPEN/CLOSED) is computed from the time, never stored.
CREATE TABLE exams (
    id                        integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    course_id                 integer      NOT NULL REFERENCES courses (id),
    title                     varchar(150) NOT NULL,
    description               text,
    instructions              text         CHECK (length(instructions) <= 4000),
    exam_type                 varchar(7)   NOT NULL CHECK (exam_type IN ('QUIZ', 'MIDTERM', 'FINAL', 'MOCK')),
    duration_minutes          integer      NOT NULL CHECK (duration_minutes BETWEEN 1 AND 300),
    allowed_attempts          integer      NOT NULL DEFAULT 1 CHECK (allowed_attempts BETWEEN 1 AND 5),
    shuffle_questions         boolean      NOT NULL DEFAULT false,
    shuffle_options           boolean      NOT NULL DEFAULT false,
    allow_handwritten_upload  boolean      NOT NULL DEFAULT false,
    pass_percentage           numeric(5,2) CHECK (pass_percentage BETWEEN 0 AND 100),
    starts_at                 timestamptz,
    ends_at                   timestamptz,
    status                    varchar(9)   NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'SCHEDULED', 'CANCELLED', 'ARCHIVED')),
    cancel_reason             varchar(500),
    created_by                integer      NOT NULL REFERENCES users (id),
    created_at                timestamptz  NOT NULL DEFAULT now(),
    updated_at                timestamptz  NOT NULL DEFAULT now(),
    CHECK (status <> 'SCHEDULED' OR (starts_at IS NOT NULL AND ends_at > starts_at))
);
CREATE INDEX exams_course_idx ON exams (course_id, status);
CREATE INDEX exams_schedule_idx ON exams (starts_at) WHERE status = 'SCHEDULED';

CREATE TABLE exam_questions (
    exam_id      integer      NOT NULL REFERENCES exams (id) ON DELETE CASCADE,
    question_id  integer      NOT NULL REFERENCES questions (id),
    order_no     integer      NOT NULL,
    marks        numeric(5,2) NOT NULL CHECK (marks > 0),
    PRIMARY KEY (exam_id, question_id),
    UNIQUE (exam_id, order_no)
);
