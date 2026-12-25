-- Module 5: announcements for a course (its lecturer) or the whole platform (admin, course_id NULL).
CREATE TABLE announcements (
    id            integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    course_id     integer      REFERENCES courses (id),
    author_id     integer      NOT NULL REFERENCES users (id),
    title         varchar(150) NOT NULL,
    content       text         NOT NULL CHECK (length(content) <= 5000),
    priority      varchar(9)   NOT NULL DEFAULT 'NORMAL' CHECK (priority IN ('NORMAL', 'IMPORTANT', 'URGENT')),
    published_at  timestamptz  NOT NULL DEFAULT now(),
    expires_at    timestamptz,
    created_at    timestamptz  NOT NULL DEFAULT now(),
    updated_at    timestamptz  NOT NULL DEFAULT now(),
    CHECK (expires_at IS NULL OR expires_at > published_at)
);
CREATE INDEX announcements_course_idx ON announcements (course_id, published_at DESC);
