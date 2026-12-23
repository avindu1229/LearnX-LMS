-- Learning materials per course topic (owner: M2): a FILE (stored_files), a NOTE (text) or a LINK.
-- language EN/SI/BI; status DRAFT -> PUBLISHED -> ARCHIVED; text_status tracks text extraction for AI search.
CREATE TABLE course_materials (
    id            integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    course_id     integer      NOT NULL REFERENCES courses (id),
    topic_id      integer      NOT NULL REFERENCES course_topics (id),
    title         varchar(150) NOT NULL,
    description   varchar(1000),
    kind          varchar(5)   NOT NULL CHECK (kind IN ('FILE', 'NOTE', 'LINK')),
    file_id       integer      REFERENCES stored_files (id),
    note_text     text,
    url           varchar(500),
    language      varchar(2)   NOT NULL DEFAULT 'EN' CHECK (language IN ('EN', 'SI', 'BI')),
    status        varchar(10)  NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'PUBLISHED', 'ARCHIVED')),
    text_status   varchar(8)   NOT NULL DEFAULT 'PENDING' CHECK (text_status IN ('PENDING', 'INDEXED', 'NO_TEXT', 'FAILED')),
    uploaded_by   integer      NOT NULL REFERENCES users (id),
    uploaded_at   timestamptz  NOT NULL DEFAULT now(),
    updated_at    timestamptz  NOT NULL DEFAULT now(),
    published_at  timestamptz,
    CHECK ((kind = 'FILE' AND file_id IS NOT NULL) OR (kind = 'NOTE' AND note_text IS NOT NULL) OR (kind = 'LINK' AND url IS NOT NULL))
);
CREATE INDEX course_materials_topic_idx ON course_materials (topic_id, status);
CREATE INDEX course_materials_course_idx ON course_materials (course_id, status);
