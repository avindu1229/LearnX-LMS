-- When a card was last reviewed (owner: M2). Used to count "flashcards reviewed today" for XP and the streak.
ALTER TABLE flashcard_reviews ADD COLUMN last_reviewed_at timestamptz;
CREATE INDEX flashcard_reviews_day_idx ON flashcard_reviews (student_id, last_reviewed_at);
