-- Module 3: exam attempts and answers (owner: M3). The server owns the timer (expires_at).
CREATE TABLE exam_attempts (
    id              integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    exam_id         integer     NOT NULL REFERENCES exams (id),
    student_id      integer     NOT NULL REFERENCES users (id),
    attempt_no      integer     NOT NULL,
    started_at      timestamptz NOT NULL DEFAULT now(),
    expires_at      timestamptz NOT NULL,
    submitted_at    timestamptz,
    status          varchar(14) NOT NULL DEFAULT 'IN_PROGRESS' CHECK (status IN ('IN_PROGRESS', 'SUBMITTED', 'AUTO_SUBMITTED')),
    question_order  jsonb       NOT NULL,   -- [questionId, ...] as shown to this student
    option_order    jsonb       NOT NULL,   -- {"questionId": [optionId, ...]}
    UNIQUE (exam_id, student_id, attempt_no)
);
CREATE UNIQUE INDEX exam_attempts_one_open ON exam_attempts (exam_id, student_id) WHERE status = 'IN_PROGRESS';
CREATE INDEX exam_attempts_expiry_idx ON exam_attempts (expires_at) WHERE status = 'IN_PROGRESS';

-- One row per exam question is inserted when the attempt starts (answer columns empty),
-- so unanswered questions still get marks (0) and appear in analytics.
CREATE TABLE attempt_answers (
    attempt_id          integer      NOT NULL REFERENCES exam_attempts (id) ON DELETE CASCADE,
    question_id         integer      NOT NULL REFERENCES questions (id),
    selected_option_id  integer      REFERENCES question_options (id),
    answer_text         text         CHECK (length(answer_text) <= 10000),
    flagged             boolean      NOT NULL DEFAULT false,
    saved_at            timestamptz,
    auto_marks          numeric(5,2),          -- set by AutoMarker for objective types
    marks_awarded       numeric(5,2),          -- final mark (auto copy or lecturer)
    feedback            text,
    marked_by           integer      REFERENCES users (id),
    marked_at           timestamptz,
    PRIMARY KEY (attempt_id, question_id)
);

