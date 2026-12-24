-- Every lesson material has a date, and it is a tute, a paper or a recording (owner: M2).
-- A recording is the kind VIDEO, so only "paper" needs a new column. Everything else is a tute.
ALTER TABLE course_materials
    ADD COLUMN is_paper    boolean NOT NULL DEFAULT false,
    ADD COLUMN lesson_date date    NOT NULL DEFAULT (now() AT TIME ZONE 'Asia/Colombo')::date,
    ADD CONSTRAINT course_materials_paper_check CHECK (NOT (is_paper AND kind = 'VIDEO'));

-- Older materials get the day when they were added. The lecturer can change it.
UPDATE course_materials SET lesson_date = (uploaded_at AT TIME ZONE 'Asia/Colombo')::date;
