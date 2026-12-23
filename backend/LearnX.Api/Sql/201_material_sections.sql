-- Text of each material, split into sections, with a full-text search index (owner: M2).
-- "Ask My Course" searches these sections and sends the best ones to the AI as reference.
CREATE TABLE material_sections (
    id             integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    material_id    integer NOT NULL REFERENCES course_materials (id) ON DELETE CASCADE,
    course_id      integer NOT NULL REFERENCES courses (id),
    topic_id       integer NOT NULL REFERENCES course_topics (id),
    page_number    integer,
    section_no     integer NOT NULL,
    section_text   text    NOT NULL,
    search_vector  tsvector GENERATED ALWAYS AS (to_tsvector('simple', section_text)) STORED,
    UNIQUE (material_id, section_no)
);
CREATE INDEX material_sections_search_idx ON material_sections USING gin (search_vector);
CREATE INDEX material_sections_course_idx ON material_sections (course_id, topic_id);
