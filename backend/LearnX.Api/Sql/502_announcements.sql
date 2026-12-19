-- Module 5: Course and platform-wide announcements

CREATE TABLE announcements (
    id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    course_id  integer REFERENCES courses (id) ON DELETE CASCADE,
    author_id  integer NOT NULL REFERENCES users (id),
    title      varchar(150) NOT NULL,
    message    varchar(2000) NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX announcements_course_idx ON announcements (course_id, created_at DESC);
CREATE INDEX announcements_created_idx ON announcements (created_at DESC);
