-- Module 5: the notifications page filters by kind, and reference types may be as long as in the plan.
CREATE INDEX IF NOT EXISTS notifications_user_category_idx ON notifications (user_id, category, created_at DESC);
ALTER TABLE notifications ALTER COLUMN reference_type TYPE varchar(30);
