-- Module 4: rule-based study recommendations per student and topic (owner: M4). Rebuilt when results are released.
CREATE TABLE recommendations (
    id           integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    student_id   integer      NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    course_id    integer      NOT NULL REFERENCES courses (id),
    topic_id     integer      NOT NULL REFERENCES course_topics (id) ON DELETE CASCADE,
    rec_type     varchar(17)  NOT NULL CHECK (rec_type IN ('REVISE', 'PRACTICE_EASY', 'PRACTICE_MEDIUM', 'PRACTICE_ADVANCED', 'ASK_TUTOR', 'FLASHCARDS', 'MOCK_EXAM')),
    priority     varchar(6)   NOT NULL CHECK (priority IN ('HIGH', 'MEDIUM', 'LOW')),
    reason       varchar(300) NOT NULL,
    status       varchar(9)   NOT NULL DEFAULT 'NEW' CHECK (status IN ('NEW', 'DONE', 'DISMISSED')),
    created_at   timestamptz  NOT NULL DEFAULT now(),
    done_at      timestamptz
);
CREATE UNIQUE INDEX recommendations_one_open ON recommendations (student_id, topic_id, rec_type) WHERE status = 'NEW';
CREATE INDEX recommendations_student_idx ON recommendations (student_id, status);
