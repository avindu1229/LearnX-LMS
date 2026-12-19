-- Module 2: Course materials, live class links, recordings, and quizzes

CREATE TABLE course_contents (
    id                integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    course_id         integer NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
    topic_id          integer REFERENCES course_topics (id) ON DELETE SET NULL,
    item_type         varchar(20) NOT NULL CHECK (item_type IN ('MATERIAL', 'LIVE_CLASS', 'RECORDING')),
    title             varchar(150) NOT NULL,
    description       varchar(1000),
    url               varchar(1000),
    file_name         varchar(255),
    file_storage_key  varchar(255),
    file_content_type varchar(100),
    scheduled_at      timestamptz,
    created_by        integer NOT NULL REFERENCES users (id),
    created_at        timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX course_contents_course_idx ON course_contents (course_id, item_type, created_at DESC);

CREATE TABLE course_quizzes (
    id                 integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    course_id          integer NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
    topic_id           integer REFERENCES course_topics (id) ON DELETE SET NULL,
    title              varchar(150) NOT NULL,
    description        varchar(500),
    time_limit_minutes integer NOT NULL DEFAULT 15 CHECK (time_limit_minutes > 0),
    is_published       boolean NOT NULL DEFAULT true,
    created_by         integer NOT NULL REFERENCES users (id),
    created_at         timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX course_quizzes_course_idx ON course_quizzes (course_id, created_at DESC);

CREATE TABLE quiz_questions (
    id             integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    quiz_id        integer NOT NULL REFERENCES course_quizzes (id) ON DELETE CASCADE,
    question_text  varchar(1000) NOT NULL,
    option_a       varchar(300) NOT NULL,
    option_b       varchar(300) NOT NULL,
    option_c       varchar(300) NOT NULL,
    option_d       varchar(300) NOT NULL,
    correct_option char(1) NOT NULL CHECK (correct_option IN ('A', 'B', 'C', 'D')),
    order_no       integer NOT NULL DEFAULT 0
);
CREATE INDEX quiz_questions_quiz_idx ON quiz_questions (quiz_id, order_no, id);

CREATE TABLE quiz_attempts (
    id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    quiz_id         integer NOT NULL REFERENCES course_quizzes (id) ON DELETE CASCADE,
    student_id      integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    score           integer NOT NULL CHECK (score >= 0),
    total_questions integer NOT NULL CHECK (total_questions > 0),
    submitted_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX quiz_attempts_student_idx ON quiz_attempts (student_id, quiz_id, submitted_at DESC);
