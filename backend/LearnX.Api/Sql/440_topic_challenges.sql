-- Module 4: students answer the question bank of a topic, and send each other challenges (owner: M4).

-- The questions that a student may practise. M4 only reads the question bank of M3.
-- A question of an exam that is not over yet is left out, so nobody sees an exam question early.
CREATE VIEW v_bank_questions AS
SELECT q.id, q.course_id, q.topic_id, q.question_type, q.difficulty, q.question_text, q.explanation, q.accepted_answers,
       CASE q.question_type
            WHEN 'MCQ' THEN (SELECT min(o.id)::text FROM question_options o WHERE o.question_id = q.id AND o.is_correct)
            WHEN 'TRUE_FALSE' THEN q.correct_answer
            ELSE q.accepted_answers ->> 0
       END AS right_answer,
       -- The options are mixed, always in the same way. The right one is never named here.
       (SELECT jsonb_agg(jsonb_build_object('id', o.id, 'text', o.option_text) ORDER BY md5(o.id::text))
        FROM question_options o WHERE o.question_id = q.id) AS options
FROM questions q
WHERE q.status = 'APPROVED'
  AND q.question_type IN ('MCQ', 'TRUE_FALSE', 'FILL_BLANK')
  AND NOT EXISTS (
        SELECT 1 FROM exam_questions eq JOIN exams e ON e.id = eq.exam_id
        WHERE eq.question_id = q.id AND (e.status = 'DRAFT' OR (e.status = 'SCHEDULED' AND e.ends_at > now())));

-- A short paper about one topic that a student sends to the class.
CREATE TABLE topic_challenges (
    id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    course_id   integer     NOT NULL REFERENCES courses (id),
    topic_id    integer     NOT NULL REFERENCES course_topics (id) ON DELETE CASCADE,
    created_by  integer     NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX topic_challenges_topic_idx ON topic_challenges (topic_id, created_at DESC);

CREATE TABLE challenge_questions (
    challenge_id  integer NOT NULL REFERENCES topic_challenges (id) ON DELETE CASCADE,
    question_id   integer NOT NULL REFERENCES questions (id) ON DELETE CASCADE,
    order_no      integer NOT NULL,
    PRIMARY KEY (challenge_id, question_id)
);

-- The best score of each student.
CREATE TABLE challenge_results (
    challenge_id  integer     NOT NULL REFERENCES topic_challenges (id) ON DELETE CASCADE,
    student_id    integer     NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    score         integer     NOT NULL,
    total         integer     NOT NULL CHECK (total > 0 AND score BETWEEN 0 AND total),
    done_at       timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (challenge_id, student_id)
);
