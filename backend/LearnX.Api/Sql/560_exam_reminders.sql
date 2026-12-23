-- Module 5: remembers which exams already had their 24-hour reminder (M5 only reads M3 through v_upcoming_exams).
CREATE TABLE exam_reminders (
    exam_id  integer     PRIMARY KEY,
    sent_at  timestamptz NOT NULL DEFAULT now()
);
