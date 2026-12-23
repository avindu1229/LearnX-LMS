-- Flashcard sets and spaced revision (owner: M2). Leitner boxes 0-4 decide when a card is due again.
-- AI or MANUAL sets; a lecturer's SHARED set must be PUBLISHED before students see it.
CREATE TABLE flashcard_sets (
    id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    course_id   integer      NOT NULL REFERENCES courses (id),
    topic_id    integer      NOT NULL REFERENCES course_topics (id),
    owner_id    integer      NOT NULL REFERENCES users (id),
    title       varchar(150) NOT NULL,
    language    varchar(2)   NOT NULL CHECK (language IN ('EN', 'SI', 'BI')),
    source      varchar(6)   NOT NULL CHECK (source IN ('AI', 'MANUAL')),
    visibility  varchar(7)   NOT NULL CHECK (visibility IN ('PRIVATE', 'SHARED')),
    status      varchar(10)  NOT NULL CHECK (status IN ('DRAFT', 'PUBLISHED', 'ARCHIVED')),
    created_at  timestamptz  NOT NULL DEFAULT now(),
    updated_at  timestamptz  NOT NULL DEFAULT now()
);
CREATE INDEX flashcard_sets_topic_idx ON flashcard_sets (course_id, topic_id, status);
CREATE TABLE flashcards (
    id        integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    set_id    integer       NOT NULL REFERENCES flashcard_sets (id) ON DELETE CASCADE,
    front     varchar(300)  NOT NULL,
    back      varchar(1000) NOT NULL,
    order_no  integer       NOT NULL
);
CREATE TABLE flashcard_reviews (
    student_id    integer     NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    flashcard_id  integer     NOT NULL REFERENCES flashcards (id) ON DELETE CASCADE,
    box           smallint    NOT NULL DEFAULT 0 CHECK (box BETWEEN 0 AND 4),
    next_due_at   timestamptz NOT NULL,
    last_rating   varchar(5)  CHECK (last_rating IN ('AGAIN', 'HARD', 'GOOD', 'EASY')),
    review_count  integer     NOT NULL DEFAULT 0,
    PRIMARY KEY (student_id, flashcard_id)
);
