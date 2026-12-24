-- Module 4: personal study plans built by rules from weak topics and the next exam (owner: M4).
CREATE TABLE study_plans (
    id               integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    student_id       integer     NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    course_id        integer     REFERENCES courses (id),
    exam_id          integer,                 -- M3 exam id (no FK: M4 only reads M3 through views)
    start_date       date        NOT NULL,
    end_date         date        NOT NULL CHECK (end_date >= start_date),
    minutes_per_day  integer     NOT NULL CHECK (minutes_per_day BETWEEN 15 AND 240),
    status           varchar(9)  NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'COMPLETED', 'ARCHIVED')),
    summary          text        NOT NULL,
    ai_worded        boolean     NOT NULL DEFAULT false,
    created_at       timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX study_plans_one_active ON study_plans (student_id) WHERE status = 'ACTIVE';

CREATE TABLE study_plan_items (
    id                integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    plan_id           integer      NOT NULL REFERENCES study_plans (id) ON DELETE CASCADE,
    item_date         date         NOT NULL,
    topic_id          integer      REFERENCES course_topics (id) ON DELETE SET NULL,
    activity          varchar(200) NOT NULL,
    activity_type     varchar(10)  NOT NULL CHECK (activity_type IN ('REVISE', 'PRACTICE', 'FLASHCARDS', 'PAST_PAPER', 'MOCK_EXAM', 'REST')),
    duration_minutes  integer      NOT NULL CHECK (duration_minutes BETWEEN 0 AND 240),
    priority          varchar(6)   NOT NULL CHECK (priority IN ('HIGH', 'MEDIUM', 'LOW')),
    status            varchar(7)   NOT NULL DEFAULT 'TODO' CHECK (status IN ('TODO', 'DONE', 'SKIPPED')),
    link              varchar(300),
    done_at           timestamptz
);
CREATE INDEX study_plan_items_plan_idx ON study_plan_items (plan_id, item_date);
