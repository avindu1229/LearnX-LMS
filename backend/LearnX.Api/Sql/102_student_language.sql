-- Student learning language (owner: M1). EN English, SI Sinhala, BI Sinhala + English (Singlish).
-- Used by the AI tutor, practice, flashcards and study recommendations as the default language.
ALTER TABLE student_profiles
    ADD COLUMN preferred_language varchar(2) NOT NULL DEFAULT 'EN' CHECK (preferred_language IN ('EN', 'SI', 'BI'));
