-- AI practice questions for self-study (owner: M2). Correct answers stay on the server; checking is
-- done by code, not AI. View v_practice_outcomes is what M4 reads for analytics.
CREATE TABLE practice_sets (
    id             integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    student_id     integer     NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    course_id      integer     NOT NULL REFERENCES courses (id),
    topic_id       integer     NOT NULL REFERENCES course_topics (id),
    question_type  varchar(12) NOT NULL CHECK (question_type IN ('MCQ', 'TRUE_FALSE', 'FILL_BLANK', 'SHORT_ANSWER')),
    difficulty     varchar(6)  NOT NULL CHECK (difficulty IN ('EASY', 'MEDIUM', 'HARD')),
    language       varchar(2)  NOT NULL CHECK (language IN ('EN', 'SI', 'BI')),
    total          integer     NOT NULL,
    score          numeric(5,2),
    checked_at     timestamptz,
    created_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX practice_sets_student_idx ON practice_sets (student_id, created_at DESC);
CREATE TABLE practice_questions (
    id                integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    set_id            integer     NOT NULL REFERENCES practice_sets (id) ON DELETE CASCADE,
    order_no          integer     NOT NULL,
    question_type     varchar(12) NOT NULL,
    question_text     text        NOT NULL,
    options           jsonb,        -- [{ "id": 1, "text": "..." }] for MCQ
    correct_answer    text,         -- option id (MCQ), TRUE/FALSE, model answer (SHORT_ANSWER)
    accepted_answers  jsonb,        -- ["...", "..."] for FILL_BLANK
    explanation       text,
    student_answer    text,
    is_correct        boolean
);
CREATE VIEW v_practice_outcomes AS
    SELECT s.student_id, s.course_id, s.topic_id, q.id AS practice_question_id,
           s.difficulty, q.is_correct, s.checked_at
    FROM practice_sets s
    JOIN practice_questions q ON q.set_id = s.id
    WHERE s.checked_at IS NOT NULL AND q.is_correct IS NOT NULL;
