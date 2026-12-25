-- Module 4: every score of a student in the question bank of a topic (owner: M4).
-- The page "My performance" shows these scores next to the quizzes, papers and challenges.
CREATE TABLE question_bank_results (
    id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    student_id  integer     NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    topic_id    integer     NOT NULL REFERENCES course_topics (id) ON DELETE CASCADE,
    score       integer     NOT NULL,
    total       integer     NOT NULL CHECK (total > 0 AND score BETWEEN 0 AND total),
    done_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX question_bank_results_student_idx ON question_bank_results (student_id, done_at DESC);
