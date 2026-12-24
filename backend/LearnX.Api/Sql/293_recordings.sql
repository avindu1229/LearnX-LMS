-- A material can also be a VIDEO: the link of a class recording (owner: M2).
-- Only the link is saved, because video files are too big for the server.
ALTER TABLE course_materials
    DROP CONSTRAINT course_materials_kind_check,
    DROP CONSTRAINT course_materials_check,
    ADD CONSTRAINT course_materials_kind_check CHECK (kind IN ('FILE', 'NOTE', 'LINK', 'VIDEO')),
    ADD CONSTRAINT course_materials_check CHECK (
        (kind = 'FILE' AND file_id IS NOT NULL)
        OR (kind = 'NOTE' AND note_text IS NOT NULL)
        OR (kind IN ('LINK', 'VIDEO') AND url IS NOT NULL));
