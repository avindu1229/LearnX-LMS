-- Module 3: question bank (owner: M3). Questions belong to a course topic; model answers are never sent to students.
CREATE TABLE questions (
    id               integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    course_id        integer      NOT NULL REFERENCES courses (id),
    topic_id         integer      NOT NULL REFERENCES course_topics (id),
    question_type    varchar(12)  NOT NULL CHECK (question_type IN ('MCQ', 'TRUE_FALSE', 'FILL_BLANK', 'SHORT_ANSWER', 'STRUCTURED', 'ESSAY')),
    difficulty       varchar(6)   NOT NULL CHECK (difficulty IN ('EASY', 'MEDIUM', 'HARD')),
    marks            numeric(5,2) NOT NULL CHECK (marks >= 0.5 AND marks <= 100),
    language         varchar(2)   NOT NULL DEFAULT 'EN' CHECK (language IN ('EN', 'SI', 'BI')),
    question_text    text         NOT NULL CHECK (length(question_text) <= 4000),
    correct_answer   varchar(5)   CHECK (correct_answer IN ('TRUE', 'FALSE')),   -- TRUE_FALSE only
    accepted_answers jsonb,                                                      -- FILL_BLANK only: ["...", ...]
    model_answer     text,                                                       -- marking guide (never sent to students)
    explanation      text,
    status           varchar(8)   NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'APPROVED', 'REJECTED', 'ARCHIVED')),
    source           varchar(6)   NOT NULL DEFAULT 'MANUAL' CHECK (source IN ('MANUAL', 'AI')),
    reject_reason    varchar(500),
    version          integer      NOT NULL DEFAULT 1,
    created_by       integer      NOT NULL REFERENCES users (id),
    created_at       timestamptz  NOT NULL DEFAULT now(),
    updated_at       timestamptz  NOT NULL DEFAULT now(),
    CHECK (question_type <> 'TRUE_FALSE' OR correct_answer IS NOT NULL),
    CHECK (question_type <> 'FILL_BLANK' OR jsonb_typeof(accepted_answers) = 'array')
);
CREATE INDEX questions_filter_idx ON questions (course_id, topic_id, status, question_type, difficulty);

CREATE TABLE question_options (
    id           integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    question_id  integer      NOT NULL REFERENCES questions (id) ON DELETE CASCADE,
    option_text  varchar(500) NOT NULL,
    is_correct   boolean      NOT NULL,
    order_no     integer      NOT NULL,
    UNIQUE (question_id, order_no)
);

CREATE TABLE question_versions (
    question_id  integer     NOT NULL REFERENCES questions (id) ON DELETE CASCADE,
    version      integer     NOT NULL,
    content      jsonb       NOT NULL,     -- the full QuestionInput before the edit
    created_by   integer     NOT NULL REFERENCES users (id),
    created_at   timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (question_id, version)
);
