-- Which materials a student opened / completed (owner: M2), for "Continue learning".
CREATE TABLE material_progress (
    student_id      integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    material_id     integer NOT NULL REFERENCES course_materials (id) ON DELETE CASCADE,
    last_opened_at  timestamptz NOT NULL DEFAULT now(),
    completed_at    timestamptz,
    PRIMARY KEY (student_id, material_id)
);
