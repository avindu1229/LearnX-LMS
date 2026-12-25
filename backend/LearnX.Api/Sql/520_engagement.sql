-- Module 5: XP points, learning days and streaks (owner: M5). Points are given once per (student, activity, source).
CREATE TABLE point_transactions (
    id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    student_id   integer      NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    activity     varchar(25)  NOT NULL,
    source_type  varchar(30)  NOT NULL,
    source_id    integer      NOT NULL,
    course_id    integer      REFERENCES courses (id),
    points       integer      NOT NULL CHECK (points >= 0),
    description  varchar(150) NOT NULL,
    created_at   timestamptz  NOT NULL DEFAULT now(),
    UNIQUE (student_id, activity, source_type, source_id)
);
CREATE INDEX point_transactions_course_idx ON point_transactions (course_id, created_at);
CREATE INDEX point_transactions_student_idx ON point_transactions (student_id, created_at DESC);

CREATE TABLE learning_days (
    student_id  integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    day         date    NOT NULL,
    activities  integer NOT NULL DEFAULT 1,
    PRIMARY KEY (student_id, day)
);

CREATE TABLE streaks (
    student_id          integer PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
    current_streak      integer NOT NULL DEFAULT 0,
    longest_streak      integer NOT NULL DEFAULT 0,
    last_activity_date  date
);
